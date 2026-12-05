'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Trash2, Star, Heart, RefreshCw, ArrowUp, ArrowDown, ListPlus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { RESOURCE_ICONS, ResourceIcon } from '@/lib/resource-icons'
import {
  type ResourceRow, type ResourceInput, type CategoryRow, type CategoryInput,
  createResource, updateResource, deleteResource, setResourceForceShow, setResourceFeatured,
  bulkAddResources, refetchFavicon, createCategory, updateCategory, deleteCategory, moveCategory,
} from '@/lib/admin/resources'

// scripts/check-resource-links.mjs writes link_status daily. 'dead'/
// 'redirect_offsite' hide the link on the public /resources page (unless
// link_force_show) — this badge is the only place an editor sees that.
const STATUS_LABEL: Record<ResourceRow['link_status'], string> = {
  unchecked: 'Not checked', ok: 'OK', redirect_offsite: 'Redirects off-site', dead: 'Dead link',
}
const STATUS_CLASS: Record<ResourceRow['link_status'], string> = {
  unchecked: 'bg-muted text-muted-foreground',
  ok: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  redirect_offsite: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  dead: 'bg-destructive/15 text-destructive',
}
const isHidden = (r: ResourceRow) => (r.link_status === 'dead' || r.link_status === 'redirect_offsite') && !r.link_force_show
const field = 'w-full rounded-md border bg-background px-2 py-1.5 text-sm'

function Favicon({ r }: { r: ResourceRow }) {
  const src = r.favicon_url || r.thumbnail_url
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className="size-6 shrink-0 rounded" /> : <span className="grid size-6 shrink-0 place-items-center rounded bg-muted text-xs font-semibold">{r.name[0]}</span>
}

function useAction() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const run = (fn: () => Promise<unknown>, after?: () => void) => {
    setError(null)
    start(async () => {
      try { await fn(); after?.(); router.refresh() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong') }
    })
  }
  return { pending, error, setError, run }
}

// ── Resource form ────────────────────────────────────────────────────────

function ResourceForm({ initial, categories, pending, onCancel, onSubmit }: {
  initial: ResourceInput; categories: CategoryRow[]; pending: boolean; onCancel: () => void; onSubmit: (i: ResourceInput) => void
}) {
  const [v, setV] = useState(initial)
  const set = <K extends keyof ResourceInput>(k: K, val: ResourceInput[K]) => setV((p) => ({ ...p, [k]: val }))
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(v) }} className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-4 md:grid-cols-2">
      <label className="space-y-1"><span className="text-xs font-medium">Name</span>
        <input value={v.name} onChange={(e) => set('name', e.target.value)} required className={field} /></label>
      <label className="space-y-1"><span className="text-xs font-medium">URL</span>
        <input value={v.url} onChange={(e) => set('url', e.target.value)} type="url" required className={field} /></label>
      <label className="space-y-1"><span className="text-xs font-medium">Category</span>
        <select value={v.categoryId} onChange={(e) => set('categoryId', e.target.value)} required className={field}>
          <option value="">Choose…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
      <label className="space-y-1"><span className="text-xs font-medium">Favicon URL (blank = fetched automatically)</span>
        <input value={v.faviconUrl ?? ''} onChange={(e) => set('faviconUrl', e.target.value || null)} className={field} /></label>
      <label className="space-y-1 md:col-span-2"><span className="text-xs font-medium">Description (one line, English)</span>
        <input value={v.description ?? ''} onChange={(e) => set('description', e.target.value)} maxLength={160} className={field} /></label>
      <label className="space-y-1 md:col-span-2"><span className="text-xs font-medium">Description (Bengali)</span>
        <input value={v.descriptionBn ?? ''} onChange={(e) => set('descriptionBn', e.target.value)} maxLength={200} className={field} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured</label>
      <div className="flex items-center gap-2 md:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>Save</Button>
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

const toInput = (r: ResourceRow): ResourceInput => ({
  categoryId: r.category_id ?? '', name: r.name, url: r.url, description: r.description,
  descriptionBn: r.description_bn, faviconUrl: r.favicon_url, featured: r.featured,
})

// ── Resources tab ────────────────────────────────────────────────────────

function ResourcesTab({ resources, categories, favorites }: { resources: ResourceRow[]; categories: CategoryRow[]; favorites: Record<string, number> }) {
  const { pending, error, run } = useAction()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState<'order' | 'name' | 'newest' | 'favorites'>('order')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [mode, setMode] = useState<'none' | 'new' | 'bulk'>('none')
  const [bulkCat, setBulkCat] = useState('')
  const [bulkText, setBulkText] = useState('')
  const [bulkResult, setBulkResult] = useState<string | null>(null)
  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = resources.filter((r) =>
      (!needle || `${r.name} ${r.url} ${r.description ?? ''}`.toLowerCase().includes(needle)) &&
      (!cat || r.category_id === cat) &&
      (!status || (status === 'hidden' ? isHidden(r) : status === 'nodesc' ? !r.description : status === 'featured' ? r.featured : r.link_status === status)))
    const by = {
      order: (a: ResourceRow, b: ResourceRow) => (catName[a.category_id ?? ''] ?? '').localeCompare(catName[b.category_id ?? ''] ?? '') || a.sort_order - b.sort_order,
      name: (a: ResourceRow, b: ResourceRow) => a.name.localeCompare(b.name),
      newest: (a: ResourceRow, b: ResourceRow) => b.created_at.localeCompare(a.created_at),
      favorites: (a: ResourceRow, b: ResourceRow) => (favorites[b.id] ?? 0) - (favorites[a.id] ?? 0),
    }[sort]
    return [...list].sort(by)
  }, [resources, q, cat, status, sort, catName, favorites])

  const missingDesc = resources.filter((r) => !r.description).length

  return (
    <div>
      {error && <p className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setMode(mode === 'new' ? 'none' : 'new')}><Plus className="size-3.5" /> New resource</Button>
        <Button size="sm" variant="outline" onClick={() => setMode(mode === 'bulk' ? 'none' : 'bulk')}><ListPlus className="size-3.5" /> Bulk add URLs</Button>
      </div>

      {mode === 'new' && (
        <div className="mb-4">
          <ResourceForm initial={{ categoryId: cat, name: '', url: '', description: null, descriptionBn: null, faviconUrl: null, featured: false }}
            categories={categories} pending={pending} onCancel={() => setMode('none')}
            onSubmit={(i) => run(() => createResource(i), () => setMode('none'))} />
        </div>
      )}

      {mode === 'bulk' && (
        <div className="mb-4 space-y-2 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">Paste up to 50 URLs (one per line). Each gets its name from the site&apos;s title and its favicon automatically. Add descriptions afterwards.</p>
          <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)} className={cn(field, 'max-w-xs')}>
            <option value="">Category…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} rows={6} placeholder={'https://coolors.co\nhttps://fonts.google.com'} className={cn(field, 'font-mono')} />
          <Button size="sm" disabled={pending || !bulkCat || !bulkText.trim()}
            onClick={() => run(async () => {
              const r = await bulkAddResources(bulkCat, bulkText)
              setBulkResult(`Added ${r.added}.${r.skipped.length ? ` Skipped: ${r.skipped.join(', ')}` : ''}`)
              setBulkText('')
            })}>{pending ? 'Adding… (fetching titles and icons)' : 'Add all'}</Button>
          {bulkResult && <p className="text-sm">{bulkResult}</p>}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, URL, description" className={cn(field, 'w-64 pl-7')} />
        </label>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={cn(field, 'w-auto')}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={cn(field, 'w-auto')}>
          <option value="">Any status</option>
          <option value="ok">Link OK</option>
          <option value="dead">Dead link</option>
          <option value="redirect_offsite">Redirects off-site</option>
          <option value="unchecked">Not checked</option>
          <option value="hidden">Hidden from site</option>
          <option value="featured">Featured</option>
          <option value="nodesc">No description ({missingDesc})</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={cn(field, 'w-auto')}>
          <option value="order">Sort: category order</option>
          <option value="name">Sort: name</option>
          <option value="newest">Sort: newest</option>
          <option value="favorites">Sort: most favourited</option>
        </select>
        <span className="text-sm text-muted-foreground">{rows.length} shown</span>
      </div>

      <div className="divide-y rounded-lg border">
        {rows.map((r) => editingId === r.id ? (
          <div key={r.id} className="p-2">
            <ResourceForm initial={toInput(r)} categories={categories} pending={pending} onCancel={() => setEditingId(null)}
              onSubmit={(i) => run(() => updateResource(r.id, i), () => setEditingId(null))} />
          </div>
        ) : (
          <div key={r.id} className={cn('flex items-center gap-3 px-3 py-2', isHidden(r) && 'opacity-60')}>
            <Favicon r={r} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.name}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_CLASS[r.link_status])}>
                  {STATUS_LABEL[r.link_status]}{isHidden(r) && ' (hidden)'}{r.link_force_show && ' (forced visible)'}
                </span>
                <span className="text-xs text-muted-foreground">{catName[r.category_id ?? ''] ?? 'No category'}</span>
              </div>
              <p className={cn('truncate text-xs', r.description ? 'text-muted-foreground' : 'italic text-amber-600')}>{r.description || 'No description yet'}</p>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-muted-foreground hover:text-primary hover:underline">{r.url}</a>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" title="Learners who saved this"><Heart className="size-3.5" />{favorites[r.id] ?? 0}</span>
            <div className="flex shrink-0 items-center gap-1">
              {(r.link_status === 'dead' || r.link_status === 'redirect_offsite') && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setResourceForceShow(r.id, !r.link_force_show))}>
                  {r.link_force_show ? 'Unforce' : 'Show anyway'}
                </Button>
              )}
              <Button size="sm" variant="ghost" disabled={pending} aria-label={r.featured ? 'Unfeature' : 'Feature'} title="Featured"
                onClick={() => run(() => setResourceFeatured(r.id, !r.featured))}>
                <Star className={cn('size-3.5', r.featured && 'fill-amber-400 text-amber-500')} />
              </Button>
              <Button size="sm" variant="ghost" disabled={pending} aria-label="Fetch favicon again" title="Fetch favicon again" onClick={() => run(() => refetchFavicon(r.id, r.url))}>
                <RefreshCw className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingId(r.id)} aria-label="Edit"><Pencil className="size-3.5" /></Button>
              <Button size="sm" variant="ghost" className="text-destructive" aria-label="Delete"
                onClick={() => { if (confirm(`Delete "${r.name}"?`)) run(() => deleteResource(r.id)) }}><Trash2 className="size-3.5" /></Button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="p-4 text-sm text-muted-foreground">Nothing matches.</p>}
      </div>
    </div>
  )
}

// ── Categories tab ───────────────────────────────────────────────────────

function CategoryForm({ initial, pending, onCancel, onSubmit }: { initial: CategoryInput; pending: boolean; onCancel: () => void; onSubmit: (i: CategoryInput) => void }) {
  const [v, setV] = useState(initial)
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(v) }} className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-4 md:grid-cols-2">
      <label className="space-y-1"><span className="text-xs font-medium">Name</span>
        <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required className={field} /></label>
      <label className="space-y-1"><span className="text-xs font-medium">Name (Bengali)</span>
        <input value={v.nameBn ?? ''} onChange={(e) => setV({ ...v, nameBn: e.target.value })} className={field} /></label>
      <label className="space-y-1"><span className="text-xs font-medium">URL slug (/resources/…)</span>
        <input value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} placeholder="made from the name if blank" className={field} /></label>
      <div className="space-y-1">
        <span className="text-xs font-medium">Icon</span>
        <div className="flex flex-wrap gap-1">
          {Object.keys(RESOURCE_ICONS).map((k) => (
            <button key={k} type="button" title={k} onClick={() => setV({ ...v, icon: k })}
              className={cn('grid size-8 place-items-center rounded-md border', v.icon === k ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted')}>
              <ResourceIcon name={k} className="size-4" />
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>Save</Button>
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

function CategoriesTab({ categories, resources }: { categories: CategoryRow[]; resources: ResourceRow[] }) {
  const { pending, error, run } = useAction()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const r of resources) if (r.category_id) m[r.category_id] = (m[r.category_id] ?? 0) + 1
    return m
  }, [resources])
  return (
    <div>
      {error && <p className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <div className="mb-4">
        {creating
          ? <CategoryForm initial={{ name: '', nameBn: null, slug: '', icon: null }} pending={pending} onCancel={() => setCreating(false)} onSubmit={(i) => run(() => createCategory(i), () => setCreating(false))} />
          : <Button size="sm" onClick={() => setCreating(true)}><Plus className="size-3.5" /> New category</Button>}
      </div>
      <div className="divide-y rounded-lg border">
        {categories.map((c, i) => editingId === c.id ? (
          <div key={c.id} className="p-2">
            <CategoryForm initial={{ name: c.name, nameBn: c.name_bn, slug: c.slug, icon: c.icon }} pending={pending} onCancel={() => setEditingId(null)}
              onSubmit={(input) => run(() => updateCategory(c.id, input), () => setEditingId(null))} />
          </div>
        ) : (
          <div key={c.id} className="flex items-center gap-3 px-3 py-2">
            <ResourceIcon name={c.icon} className="size-4 text-primary" />
            <div className="min-w-0 flex-1">
              <span className="font-medium">{c.name}</span>
              {c.name_bn && <span className="ml-2 text-sm text-muted-foreground">{c.name_bn}</span>}
              <p className="text-xs text-muted-foreground">/resources/{c.slug} · {counts[c.id] ?? 0} resources</p>
            </div>
            <Button size="sm" variant="ghost" disabled={pending || i === 0} aria-label="Move up" onClick={() => run(() => moveCategory(c.id, -1))}><ArrowUp className="size-3.5" /></Button>
            <Button size="sm" variant="ghost" disabled={pending || i === categories.length - 1} aria-label="Move down" onClick={() => run(() => moveCategory(c.id, 1))}><ArrowDown className="size-3.5" /></Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingId(c.id)} aria-label="Edit"><Pencil className="size-3.5" /></Button>
            <Button size="sm" variant="ghost" className="text-destructive" aria-label="Delete"
              onClick={() => { if (confirm(`Delete category "${c.name}"?`)) run(() => deleteCategory(c.id)) }}><Trash2 className="size-3.5" /></Button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ResourcesManager({ resources, categories, favorites }: { resources: ResourceRow[]; categories: CategoryRow[]; favorites: Record<string, number> }) {
  const [tab, setTab] = useState<'resources' | 'categories'>('resources')
  return (
    <div>
      <div className="mb-6 flex gap-1 border-b">
        {(['resources', 'categories'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm font-medium capitalize', tab === t ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {t} <span className="text-muted-foreground">({t === 'resources' ? resources.length : categories.length})</span>
          </button>
        ))}
      </div>
      {tab === 'resources'
        ? <ResourcesTab resources={resources} categories={categories} favorites={favorites} />
        : <CategoriesTab categories={categories} resources={resources} />}
    </div>
  )
}
