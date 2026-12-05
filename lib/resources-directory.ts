import type { Resource, ResourceCategory } from '@/lib/content'

// Card shape sent to the browser for /resources (kept small: ~3,000 tools).
export type DirectoryResource = {
  id: string
  category_id: string | null
  name: string
  url: string
  description: string | null
  featured: boolean
  created_at: string
  icon: string | null
  // Site allows being shown in our preview iframe; null = not checked yet.
  embeddable: boolean | null
}

export const NEW_DAYS = 30

export function toDirectory(rows: Resource[]): DirectoryResource[] {
  return rows.map((r) => ({
    id: r.id, category_id: r.category_id, name: r.name, url: r.url, description: r.description,
    featured: r.featured ?? false, created_at: r.created_at, icon: r.favicon_url || r.thumbnail_url, embeddable: r.embeddable ?? null,
  }))
}

export type DirectoryPage = {
  categories: ResourceCategory[]
  counts: Record<string, number>
  total: number
  featured: DirectoryResource[]
  fresh: DirectoryResource[]
  // Category page: all its tools. Overview: the first PREVIEW of each category.
  items: DirectoryResource[]
}

const PREVIEW = 8

export function buildDirectoryPage(categories: ResourceCategory[], rows: Resource[], activeId: string | null, now: number): DirectoryPage {
  // Within a category, tools that open in the live preview come first, then
  // the undecided ones, then the ones that refuse (user's request 2026-12-05:
  // the first tool shown should work). Stable sort, so the admin's
  // sort_order still decides within each group. Done here, not stored, so it
  // follows every re-run of scripts/check-embeddable.mjs automatically.
  const rank = (r: DirectoryResource) => (r.embeddable === true ? 0 : r.embeddable === null ? 1 : 2)
  const all = toDirectory(rows).sort((a, b) => rank(a) - rank(b))
  const counts: Record<string, number> = {}
  for (const r of all) if (r.category_id) counts[r.category_id] = (counts[r.category_id] ?? 0) + 1
  const featured = all.filter((r) => r.featured)
  const fresh = all
    .filter((r) => now - new Date(r.created_at).getTime() < NEW_DAYS * 864e5)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 48)
  let items: DirectoryResource[]
  if (activeId) {
    items = all.filter((r) => r.category_id === activeId)
  } else {
    const taken: Record<string, number> = {}
    items = all.filter((r) => r.category_id && (taken[r.category_id] = (taken[r.category_id] ?? 0) + 1) <= PREVIEW)
  }
  return { categories, counts, total: all.length, featured, fresh, items }
}
