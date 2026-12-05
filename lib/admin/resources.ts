'use server'

import { revalidateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { logActivity } from '@/lib/admin/activity'
import { uploadToCloudinary } from '@/lib/storage'

export type ResourceRow = {
  id: string
  group_name: string
  category_id: string | null
  name: string
  url: string
  thumbnail_url: string | null
  favicon_url: string | null
  description: string | null
  description_bn: string | null
  featured: boolean
  created_at: string
  sort_order: number
  link_status: 'unchecked' | 'ok' | 'redirect_offsite' | 'dead'
  link_checked_at: string | null
  link_force_show: boolean
}

export type CategoryRow = {
  id: string
  slug: string
  name: string
  name_bn: string | null
  icon: string | null
  sort_order: number
}

const refresh = () => revalidateTag('resources', { expire: 0 })

// Writes are guarded by RLS, but bulk add and favicon fetching make outbound
// requests and Cloudinary uploads BEFORE any write, so check staff rights first.
async function assertEditor(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.rpc('can_edit')
  if (error || data !== true) throw new Error('Not allowed')
}

// ── Resources ────────────────────────────────────────────────────────────

// Admin-only override for a flagged link (checker false positive — WAF-
// blocked the checker, site requires auth, etc.). Doesn't touch
// link_status itself so the next successful check still clears it normally.
export async function setResourceForceShow(id: string, forceShow: boolean) {
  const supabase = await createClient()
  const { error } = await supabase.from('resources').update({ link_force_show: forceShow }).eq('id', id)
  if (error) throw new Error(error.message)
  await logActivity('updated', 'resource', id, forceShow ? 'force-show on' : 'force-show off')
  refresh()
}

export async function setResourceFeatured(id: string, featured: boolean) {
  const supabase = await createClient()
  const { error } = await supabase.from('resources').update({ featured }).eq('id', id)
  if (error) throw new Error(error.message)
  await logActivity('updated', 'resource', id, featured ? 'featured on' : 'featured off')
  refresh()
}

export async function listResourcesForAdmin(): Promise<ResourceRow[]> {
  const supabase = await createClient()
  // Paged: PostgREST caps a response at 1,000 rows.
  const rows: ResourceRow[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('resources').select('*').order('sort_order').order('id').range(from, from + 999)
    if (error) throw new Error(error.message)
    rows.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return rows
}

// Favourite count per resource (migration 015's staff-only function).
export async function favoriteCounts(): Promise<Record<string, number>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('resource_favorite_counts')
  if (error) return {}
  return Object.fromEntries((data as { resource_id: string; favorites: number }[]).map((r) => [r.resource_id, Number(r.favorites)]))
}

export type ResourceInput = {
  categoryId: string
  name: string
  url: string
  description: string | null
  descriptionBn: string | null
  faviconUrl: string | null
  featured: boolean
}

// group_name is NOT NULL and the old link checker / backups still read it, so
// it is kept equal to the category's name.
async function categoryName(supabase: Awaited<ReturnType<typeof createClient>>, categoryId: string) {
  const { data, error } = await supabase.from('resource_categories').select('name').eq('id', categoryId).single()
  if (error) throw new Error('Pick a category')
  return data.name as string
}

function cleanUrl(raw: string) {
  const u = new URL(raw.trim())
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('URL must start with http(s)://')
  return u.toString()
}

export async function createResource(input: ResourceInput): Promise<string> {
  const supabase = await createClient()
  await assertEditor(supabase)
  const group = await categoryName(supabase, input.categoryId)
  const { count } = await supabase.from('resources').select('id', { count: 'exact', head: true }).eq('category_id', input.categoryId)
  const url = cleanUrl(input.url)
  const { data, error } = await supabase.from('resources').insert({
    category_id: input.categoryId,
    group_name: group,
    name: input.name.trim(),
    url,
    description: input.description?.trim() || null,
    description_bn: input.descriptionBn?.trim() || null,
    favicon_url: input.faviconUrl || (await fetchFavicon(url).catch(() => null)),
    featured: input.featured,
    sort_order: (count ?? 0) + 1,
  }).select('id').single()
  if (error) throw new Error(error.message)
  await logActivity('created', 'resource', data.id, input.name)
  refresh()
  return data.id
}

export async function updateResource(id: string, input: ResourceInput) {
  const supabase = await createClient()
  const group = await categoryName(supabase, input.categoryId)
  const { error } = await supabase
    .from('resources')
    .update({
      category_id: input.categoryId,
      group_name: group,
      name: input.name.trim(),
      url: cleanUrl(input.url),
      description: input.description?.trim() || null,
      description_bn: input.descriptionBn?.trim() || null,
      favicon_url: input.faviconUrl || null,
      featured: input.featured,
    })
    .eq('id', id)
  if (error) throw new Error(error.message)
  await logActivity('updated', 'resource', id, input.name)
  refresh()
}

export async function deleteResource(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('resources').delete().eq('id', id)
  if (error) throw new Error(error.message)
  await logActivity('deleted', 'resource', id, null)
  refresh()
}

// Paste many URLs at once: each becomes a resource named after its page title
// (falls back to the domain), with its favicon saved to Cloudinary.
// Descriptions are left empty on purpose: write them, don't copy the site's own.
export async function bulkAddResources(categoryId: string, rawUrls: string): Promise<{ added: number; skipped: string[] }> {
  const supabase = await createClient()
  await assertEditor(supabase)
  const group = await categoryName(supabase, categoryId)
  const known = new Set<string>()
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from('resources').select('url').order('id').range(from, from + 999)
    for (const r of data ?? []) known.add(normalize(r.url))
    if (!data || data.length < 1000) break
  }
  const { count } = await supabase.from('resources').select('id', { count: 'exact', head: true }).eq('category_id', categoryId)
  let order = count ?? 0
  const skipped: string[] = []
  let added = 0
  const lines = rawUrls.split(/\s+/).map((s) => s.trim()).filter(Boolean).slice(0, 50)
  for (const line of lines) {
    let url: string
    try { url = cleanUrl(line.startsWith('http') ? line : `https://${line}`) } catch { skipped.push(`${line} (not a URL)`); continue }
    if (known.has(normalize(url))) { skipped.push(`${line} (already listed)`); continue }
    const [name, favicon] = await Promise.all([pageTitle(url), fetchFavicon(url).catch(() => null)])
    const { error } = await supabase.from('resources').insert({
      category_id: categoryId, group_name: group, name, url, favicon_url: favicon, sort_order: ++order,
    })
    if (error) { skipped.push(`${line} (${error.message})`); continue }
    known.add(normalize(url))
    added++
  }
  await logActivity('created', 'resource', null, `bulk add: ${added}`)
  refresh()
  return { added, skipped }
}

const normalize = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase()

async function pageTitle(url: string): Promise<string> {
  const host = new URL(url).hostname.replace(/^www\./, '')
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (resource directory)' } })
    const html = (await r.text()).slice(0, 200_000)
    const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)/i)?.[1]
    const title = og || html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]
    // "Coolors - The super fast color palettes generator!" -> "Coolors"
    const clean = title?.split(/\s[-|–—:·]\s/)[0].replace(/&amp;/g, '&').trim()
    return clean && clean.length <= 60 ? clean : host
  } catch {
    return host
  }
}

// Fetched once, server-side, then served from Cloudinary: visitors' browsers
// never contact a third party for icons.
async function fetchFavicon(url: string): Promise<string | null> {
  const host = new URL(url).hostname.replace(/^www\./, '')
  const r = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) return null
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.byteLength < 100) return null
  return uploadToCloudinary(buf, `docs/resources/favicons/${host.replace(/[^a-z0-9.-]/gi, '-')}`, 'image')
}

export async function refetchFavicon(id: string, url: string) {
  const supabase = await createClient()
  await assertEditor(supabase)
  const favicon = await fetchFavicon(cleanUrl(url))
  if (!favicon) throw new Error('No favicon found for that site')
  const { error } = await supabase.from('resources').update({ favicon_url: favicon }).eq('id', id)
  if (error) throw new Error(error.message)
  refresh()
}

// ── Categories ───────────────────────────────────────────────────────────

export async function listCategoriesForAdmin(): Promise<CategoryRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('resource_categories').select('id, slug, name, name_bn, icon, sort_order').order('sort_order')
  if (error) throw new Error(error.message)
  return data ?? []
}

export type CategoryInput = { name: string; nameBn: string | null; slug: string; icon: string | null }

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export async function createCategory(input: CategoryInput) {
  const supabase = await createClient()
  const { data: last } = await supabase.from('resource_categories').select('sort_order').order('sort_order', { ascending: false }).limit(1).maybeSingle()
  const { error } = await supabase.from('resource_categories').insert({
    name: input.name.trim(),
    name_bn: input.nameBn?.trim() || null,
    slug: slugify(input.slug || input.name),
    icon: input.icon,
    sort_order: (last?.sort_order ?? 0) + 10,
  })
  if (error) throw new Error(error.message.includes('duplicate') ? 'That URL slug is already used' : error.message)
  await logActivity('created', 'resource', null, `category ${input.name}`)
  refresh()
}

export async function updateCategory(id: string, input: CategoryInput) {
  const supabase = await createClient()
  const name = input.name.trim()
  const { error } = await supabase.from('resource_categories').update({
    name, name_bn: input.nameBn?.trim() || null, slug: slugify(input.slug || name), icon: input.icon,
  }).eq('id', id)
  if (error) throw new Error(error.message.includes('duplicate') ? 'That URL slug is already used' : error.message)
  await supabase.from('resources').update({ group_name: name }).eq('category_id', id)
  await logActivity('updated', 'resource', id, `category ${name}`)
  refresh()
}

// Refuses while the category still has resources, so nothing is orphaned.
export async function deleteCategory(id: string) {
  const supabase = await createClient()
  const { count } = await supabase.from('resources').select('id', { count: 'exact', head: true }).eq('category_id', id)
  if (count) throw new Error(`Move or delete its ${count} resources first`)
  const { error } = await supabase.from('resource_categories').delete().eq('id', id)
  if (error) throw new Error(error.message)
  await logActivity('deleted', 'resource', id, 'category')
  refresh()
}

// Swap with the neighbour above (-1) or below (+1).
export async function moveCategory(id: string, direction: -1 | 1) {
  const supabase = await createClient()
  const { data } = await supabase.from('resource_categories').select('id, sort_order').order('sort_order')
  const list = data ?? []
  const i = list.findIndex((c) => c.id === id)
  const j = i + direction
  if (i < 0 || j < 0 || j >= list.length) return
  await supabase.from('resource_categories').update({ sort_order: list[j].sort_order }).eq('id', list[i].id)
  await supabase.from('resource_categories').update({ sort_order: list[i].sort_order }).eq('id', list[j].id)
  refresh()
}
