'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Heart, Star, Sparkles, LayoutGrid, Search, PanelLeft, ExternalLink, X, Lock, Share2, Check, Loader2, Globe } from 'lucide-react'
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar,
} from '@/components/magic/sidebar'
import { ResourceIcon } from '@/lib/resource-icons'
import { openSignIn, useAccount } from '@/lib/account-state'
import { resourceIndexAction } from '@/lib/actions'
import { NEW_DAYS, type DirectoryPage, type DirectoryResource } from '@/lib/resources-directory'
import type { ResourceCategory } from '@/lib/content'
import { cn } from '@/lib/utils'

// thestocks.im-style directory (2026-12-05): category sidebar | tool list |
// live preview of the selected site in a browser-like frame. Below lg the
// preview pane is dropped: rows show descriptions and open the site directly.

// Outbound clicks carry our UTM tags so tool owners see docs.learncomputer.in
// in their analytics. Existing utm_* params on a stored URL are left alone.
function withUtm(url: string): string {
  try {
    const u = new URL(url)
    if (u.searchParams.has('utm_source')) return url
    u.searchParams.set('utm_source', 'docs.learncomputer.in')
    u.searchParams.set('utm_medium', 'referral')
    u.searchParams.set('utm_campaign', 'resources')
    return u.toString()
  } catch {
    return url
  }
}

type View = 'all' | 'saved' | 'featured' | 'new'

const EMPTY: Set<string> = new Set()
const PANE_H = 'h-[calc(100dvh-3.5rem)]' // viewport minus the site header (top-14)
const isNew = (r: DirectoryResource) => Date.now() - new Date(r.created_at).getTime() < NEW_DAYS * 864e5
const domain = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }
const prettyUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

// ── Favourites: one row per (account, tool) in resource_favorites ─────────
// Signed-out visitors get the sign-in dialog. supabase-js is loaded only for
// signed-in visitors, so the page stays light for everyone else.
function useFavorites() {
  const account = useAccount()
  // Keyed by user, so signing out (or switching accounts) never shows the
  // previous account's hearts.
  const [store, setStore] = useState<{ user: string | null; ids: Set<string> }>({ user: null, ids: new Set() })
  const userId = account.status === 'signed-in' ? account.user?.id ?? null : null
  const ids = store.user === userId ? store.ids : EMPTY
  const setIds = (fn: (prev: Set<string>) => Set<string>) => setStore((s) => ({ user: userId, ids: fn(s.user === userId ? s.ids : EMPTY) }))

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    import('@/lib/supabase/learner').then(async ({ learnerClient }) => {
      const { data } = await learnerClient().from('resource_favorites').select('resource_id')
      if (!cancelled && data) setStore({ user: userId, ids: new Set(data.map((r) => r.resource_id as string)) })
    })
    return () => { cancelled = true }
  }, [userId])

  async function toggle(id: string) {
    if (!userId) { openSignIn(); return }
    const had = ids.has(id)
    setIds((prev) => { const n = new Set(prev); if (had) n.delete(id); else n.add(id); return n })
    const { learnerClient } = await import('@/lib/supabase/learner')
    const sb = learnerClient()
    const { error } = had
      ? await sb.from('resource_favorites').delete().eq('user_id', userId).eq('resource_id', id)
      : await sb.from('resource_favorites').insert({ user_id: userId, resource_id: id })
    if (error) setIds((prev) => { const n = new Set(prev); if (had) n.add(id); else n.delete(id); return n })
  }

  return { ids, toggle, signedIn: !!userId, unknown: account.status === 'unknown' }
}
type Favorites = ReturnType<typeof useFavorites>

// Full list for search / Saved / shared links, fetched once on first need.
function useFullIndex(needed: boolean) {
  const [all, setAll] = useState<DirectoryResource[] | null>(null)
  const started = useRef(false)
  useEffect(() => {
    if (!needed || started.current) return
    started.current = true
    resourceIndexAction().then(setAll).catch(() => { started.current = false })
  }, [needed])
  return all
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const on = () => setDesktop(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return desktop
}

function Favicon({ r, size = 'sm' }: { r: DirectoryResource; size?: 'sm' | 'lg' }) {
  const box = size === 'lg' ? 'size-16 rounded-2xl' : 'size-6 rounded-md'
  const img = size === 'lg' ? 'size-10' : 'size-4'
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden border bg-background', box)}>
      {r.icon
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={r.icon} alt="" loading="lazy" className={cn('object-contain', img)} />
        : <span className={cn('font-semibold text-muted-foreground', size === 'lg' ? 'text-2xl' : 'text-xs')}>{r.name[0]}</span>}
    </span>
  )
}

// ── Tool list (middle column) ─────────────────────────────────────────────

function ToolRow({ r, active, saved, desktop, onSelect, onToggleSave }: {
  r: DirectoryResource; active: boolean; saved: boolean; desktop: boolean; onSelect: () => void; onToggleSave: () => void
}) {
  return (
    <li className="group relative">
      <a
        href={withUtm(r.url)}
        target="_blank"
        rel="noopener noreferrer"
        title={r.description ? `${r.name}\n${r.description}` : r.name}
        aria-current={active ? 'true' : undefined}
        onClick={(e) => {
          // Desktop: preview in the pane. Ctrl/Cmd/Shift/middle click still open a tab.
          if (!desktop || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
          e.preventDefault()
          onSelect()
        }}
        className={cn(
          'flex items-start gap-2.5 border-l-2 py-2 pl-3 pr-10 text-sm transition-colors',
          active ? 'border-primary bg-accent font-medium text-accent-foreground' : 'border-transparent hover:bg-muted/60'
        )}
      >
        <Favicon r={r} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate">{r.name}</span>
            {isNew(r) && <span className="shrink-0 rounded-full bg-primary/10 px-1.5 text-xs font-medium text-primary">New</span>}
          </span>
          {/* Phones have no preview pane, so the list carries the description. */}
          {r.description && <span className="mt-0.5 line-clamp-2 text-xs font-normal text-muted-foreground lg:hidden">{r.description}</span>}
        </span>
        {r.featured && <Star className="mt-1 size-3.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Featured" />}
      </a>
      {/* Sibling, not inside the link: a button can't be nested in an <a>.
          Shown on row hover / keyboard focus, always when saved, and always on
          touch screens (no hover there). */}
      <button
        type="button"
        onClick={onToggleSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${r.name} from saved` : `Save ${r.name}`}
        title={saved ? 'Saved' : 'Save'}
        className={cn(
          'absolute right-2 top-1.5 grid size-7 place-items-center rounded-md transition-opacity hover:bg-muted focus-visible:opacity-100',
          saved ? 'text-rose-500 opacity-100' : 'text-muted-foreground opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100'
        )}
      >
        <Heart className={cn('size-4', saved && 'fill-current')} />
      </button>
    </li>
  )
}

function ListGroup({ label, children, action }: { label: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="py-2">
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</h2>
        {action}
      </div>
      <ul>{children}</ul>
    </section>
  )
}

// ── Preview (right column) ────────────────────────────────────────────────

function PreviewPane({ r, fav, categoryName }: { r: DirectoryResource | null; fav: Favorites; categoryName: string | null }) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [slowUrl, setSlowUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [forcedUrl, setForcedUrl] = useState<string | null>(null)
  const url = r?.url ?? null
  // Only sites known to allow framing are embedded; the rest (refusing, or
  // not determinable — bot-protected sites hide their headers) get the info
  // card, with "Try preview anyway" for the undetermined ones.
  const blocked = !!r && r.embeddable !== true && forcedUrl !== r.url
  const loading = !!url && !blocked && loadedUrl !== url

  // After 8 s without a load event, offer the new-tab escape hatch.
  useEffect(() => {
    if (!url || blocked) return
    const t = setTimeout(() => setSlowUrl(url), 8000)
    return () => clearTimeout(t)
  }, [url, blocked])

  if (!r) {
    return (
      <div className="grid h-full place-items-center p-8 text-center text-muted-foreground">
        <div><Globe className="mx-auto size-10" /><p className="mt-3">Pick a tool on the left to preview it here.</p></div>
      </div>
    )
  }

  async function share() {
    const link = `${location.origin}${location.pathname}?tool=${r!.id}`
    if (navigator.share) {
      try { await navigator.share({ title: r!.name, text: r!.description ?? undefined, url: link }) } catch { /* cancelled */ }
      return
    }
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const saved = fav.ids.has(r.id)
  const btn = 'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

  return (
    <div className="flex h-full flex-col">
      {/* Browser-style bar */}
      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm">
          <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate select-all">{prettyUrl(r.url)}</span>
        </div>
        <button type="button" onClick={() => fav.toggle(r.id)} aria-pressed={saved} className={cn(btn, saved && 'text-rose-500 hover:text-rose-500')}>
          <Heart className={cn('size-4', saved && 'fill-current')} /> {saved ? 'Saved' : 'Save'}
        </button>
        <a href={withUtm(r.url)} target="_blank" rel="noopener noreferrer" className={btn} title="Open in a new tab" aria-label="Open in a new tab">
          <ExternalLink className="size-4" />
        </a>
        <button type="button" onClick={share} className={btn} title="Share" aria-label="Share">
          {copied ? <><Check className="size-4" /> Copied</> : <Share2 className="size-4" />}
        </button>
      </div>
      {/* What it is, in one line */}
      <div className="flex min-w-0 items-center gap-2 border-b px-4 py-2 text-sm">
        <Favicon r={r} />
        <span className="shrink-0 font-medium">{r.name}</span>
        {categoryName && <span className="shrink-0 text-muted-foreground">· {categoryName}</span>}
        {r.description && <span className="truncate text-muted-foreground">· {r.description}</span>}
      </div>

      <div className="relative min-h-0 flex-1 bg-muted/20">
        {blocked ? (
          <div className="grid h-full place-items-center p-8">
            <div className="max-w-md text-center">
              <div className="flex justify-center"><Favicon r={r} size="lg" /></div>
              <h3 className="mt-4 text-xl font-semibold">{r.name}</h3>
              <p className="text-sm text-muted-foreground">{domain(r.url)}</p>
              {r.description && <p className="mt-3 text-muted-foreground">{r.description}</p>}
              <a href={withUtm(r.url)} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                Open website <ExternalLink className="size-4" />
              </a>
              {r.embeddable === false
                ? <p className="mt-4 text-xs text-muted-foreground">This site doesn&apos;t allow previews inside other websites.</p>
                : (
                  <p className="mt-4 text-xs text-muted-foreground">
                    Preview may not be available for this site.{' '}
                    <button type="button" onClick={() => setForcedUrl(r.url)} className="text-primary hover:underline">Try preview anyway</button>
                  </p>
                )}
            </div>
          </div>
        ) : (
          <>
            <iframe
              key={r.url}
              src={r.url}
              title={`${r.name} preview`}
              onLoad={() => setLoadedUrl(r.url)}
              // The framed page keeps its own origin, never ours, so allowing
              // scripts + same-origin gives it nothing of this site's.
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
              referrerPolicy="strict-origin-when-cross-origin"
              className="size-full border-0 bg-white"
            />
            {loading && (
              <div className="absolute inset-0 grid place-items-center bg-background/70">
                <div className="text-center text-sm text-muted-foreground">
                  <Loader2 className="mx-auto size-6 animate-spin" />
                  <p className="mt-2">Loading {domain(r.url)}…</p>
                  {slowUrl === r.url && (
                    <a href={withUtm(r.url)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-primary hover:underline">
                      Taking a while? Open it in a new tab <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ── Category sidebar (left column) ────────────────────────────────────────

function DirectorySidebar({ categories, counts, active, view, setView, savedCount, featuredCount, newCount, total }: {
  categories: ResourceCategory[]; counts: Record<string, number>; active: string | null; view: View; setView: (v: View) => void
  savedCount: number; featuredCount: number; newCount: number; total: number
}) {
  const { isMobile, setOpenMobile } = useSidebar()
  const close = () => { if (isMobile) setOpenMobile(false) }
  const quick: { v: View; label: string; icon: React.ReactNode; count: number }[] = [
    { v: 'all', label: 'Home', icon: <LayoutGrid />, count: total },
    { v: 'saved', label: 'Saved', icon: <Heart />, count: savedCount },
    { v: 'featured', label: 'Featured', icon: <Star />, count: featuredCount },
    { v: 'new', label: 'New this month', icon: <Sparkles />, count: newCount },
  ]
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center justify-end">
        <SidebarTrigger aria-label="Collapse or expand the categories" />
      </SidebarHeader>
      <SidebarContent className="px-2">
        <SidebarMenu>
          {quick.filter((q) => q.v === 'all' || q.v === 'saved' || q.count > 0).map((q) => (
            <SidebarMenuItem key={q.v}>
              <SidebarMenuButton asChild isActive={!active && view === q.v} tooltip={q.label}>
                <Link href={q.v === 'all' ? '/resources' : `/resources#${q.v}`} onClick={() => { if (!active) setView(q.v); close() }}>
                  {q.icon}<span>{q.label}</span>
                </Link>
              </SidebarMenuButton>
              <SidebarMenuBadge>{q.count.toLocaleString('en-IN')}</SidebarMenuBadge>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        <SidebarGroup className="px-0">
          <SidebarGroupLabel>Categories</SidebarGroupLabel>
          <SidebarMenu>
            {categories.filter((c) => counts[c.id]).map((c) => (
              <SidebarMenuItem key={c.id}>
                <SidebarMenuButton asChild isActive={active === c.slug} tooltip={c.name}>
                  <Link href={`/resources/${c.slug}`} onClick={close}>
                    <ResourceIcon name={c.icon} /><span>{c.name}</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuBadge>{counts[c.id]}</SidebarMenuBadge>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}

function MobileCategoriesButton() {
  const { toggleSidebar } = useSidebar()
  return (
    <button type="button" onClick={toggleSidebar} aria-label="Categories" className="grid size-9 shrink-0 place-items-center rounded-lg border md:hidden">
      <PanelLeft className="size-4" />
    </button>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────

const PAGE = 150

export function ResourceDirectory({ page, activeSlug }: { page: DirectoryPage; activeSlug: string | null }) {
  const { categories, counts, total, featured, fresh, items } = page
  const fav = useFavorites()
  const desktop = useIsDesktop()
  const [view, setView] = useState<View>('all')
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const active = activeSlug ? categories.find((c) => c.slug === activeSlug) ?? null : null
  const needle = q.trim().toLowerCase()
  const all = useFullIndex(needle.length > 0 || (!active && view === 'saved') || !!selectedId)
  const catName = useCallback((id: string | null) => categories.find((c) => c.id === id)?.name ?? null, [categories])

  // #saved / #featured / #new from the sidebar; ?tool=<id> from a shared link.
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); if (h === 'saved' || h === 'featured' || h === 'new') setView(h); else if (!h) setView('all') }
    // Read after mount (not in useState's initialiser) so the server HTML and
    // the first client render match.
    const readTool = () => { const tool = new URLSearchParams(location.search).get('tool'); if (tool) setSelectedId(tool) }
    read()
    readTool()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  // "/" focuses search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === '/' && !(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable)) {
        e.preventDefault(); searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // On a category page its items are the whole category, so search works at
  // once; elsewhere it waits for the full list.
  const pool = active ? items : all
  const results = needle && pool
    ? pool.filter((r) => `${r.name} ${r.description ?? ''} ${domain(r.url)}`.toLowerCase().includes(needle))
    : null
  const savedList = (all ?? []).filter((r) => fav.ids.has(r.id))

  // What the list shows, in order: on desktop the first one is previewed by default.
  let visible: DirectoryResource[]
  if (needle) visible = results ?? []
  else if (active) visible = items
  else if (view === 'saved') visible = savedList
  else if (view === 'featured') visible = featured
  else if (view === 'new') visible = fresh
  else visible = [...featured, ...fresh, ...items]

  const findById = (id: string | null) => !id ? null
    : visible.find((r) => r.id === id) ?? items.find((r) => r.id === id) ?? fresh.find((r) => r.id === id) ?? all?.find((r) => r.id === id) ?? null
  const selected = findById(selectedId) ?? (desktop ? visible[0] ?? null : null)

  function select(r: DirectoryResource) {
    setSelectedId(r.id)
    history.replaceState(null, '', `${location.pathname}?tool=${r.id}${location.hash}`)
  }
  const row = (r: DirectoryResource, key = r.id) => (
    <ToolRow key={key} r={r} active={selected?.id === r.id} saved={fav.ids.has(r.id)} desktop={desktop} onSelect={() => select(r)} onToggleSave={() => fav.toggle(r.id)} />
  )

  const title = active ? active.name
    : view === 'saved' ? 'Saved tools' : view === 'featured' ? 'Featured' : view === 'new' ? 'New this month' : 'All tools'
  const subtitle = needle ? (results ? `${results.length.toLocaleString('en-IN')} matches` : 'Searching…')
    : active ? `${items.length.toLocaleString('en-IN')} tools` : `${total.toLocaleString('en-IN')} free tools and resources`

  let list: React.ReactNode
  if (needle) {
    list = !results ? <p className="p-4 text-sm text-muted-foreground">Searching all {total.toLocaleString('en-IN')} tools…</p>
      : results.length ? <ul className="py-2">{results.slice(0, shown).map((r) => row(r))}</ul>
      : <p className="p-4 text-sm text-muted-foreground">No tools match &ldquo;{q}&rdquo;{active && ` in ${active.name}`}.</p>
  } else if (active) {
    list = <ul className="py-2">{items.slice(0, shown).map((r) => row(r))}</ul>
  } else if (view === 'saved') {
    list = fav.unknown ? null : !fav.signedIn ? (
      <div className="m-3 rounded-xl border border-dashed p-6 text-center">
        <Heart className="mx-auto size-7 text-muted-foreground" />
        <p className="mt-2 font-medium">Sign in to save tools</p>
        <p className="mt-1 text-sm text-muted-foreground">Your saved list follows your account on every device.</p>
        <button type="button" onClick={openSignIn} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Sign in</button>
      </div>
    ) : !all ? <p className="p-4 text-sm text-muted-foreground">Loading your saved tools…</p>
      : savedList.length ? <ul className="py-2">{savedList.map((r) => row(r))}</ul>
      : <p className="p-4 text-sm text-muted-foreground">Nothing saved yet. Press Save on any tool to keep it here.</p>
  } else if (view === 'featured') {
    list = <ul className="py-2">{featured.map((r) => row(r))}</ul>
  } else if (view === 'new') {
    list = <ul className="py-2">{fresh.map((r) => row(r))}</ul>
  } else {
    list = (
      <>
        {featured.length > 0 && <ListGroup label="Featured">{featured.map((r) => row(r, `f-${r.id}`))}</ListGroup>}
        {fresh.length > 0 && <ListGroup label="Recently added">{fresh.slice(0, 12).map((r) => row(r, `n-${r.id}`))}</ListGroup>}
        {categories.filter((c) => counts[c.id]).map((c) => (
          <ListGroup key={c.id} label={c.name} action={<Link href={`/resources/${c.slug}`} className="text-xs text-muted-foreground hover:text-primary">All {counts[c.id]} →</Link>}>
            {items.filter((r) => r.category_id === c.id).map((r) => row(r))}
          </ListGroup>
        ))}
      </>
    )
  }
  const moreCount = (needle ? results?.length ?? 0 : active ? items.length : 0) - shown

  return (
    <SidebarProvider>
      <DirectorySidebar categories={categories} counts={counts} active={activeSlug} view={view} setView={setView}
        savedCount={fav.ids.size} featuredCount={featured.length} newCount={fresh.length} total={total} />
      <SidebarInset className="min-w-0 flex-row">
        {/* Middle: tool list */}
        <div className={cn('sticky top-14 flex w-full shrink-0 flex-col border-r lg:w-80 xl:w-96', PANE_H)}>
          <div className="border-b px-3 pb-3 pt-4">
            <div className="flex items-center gap-2">
              <MobileCategoriesButton />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              </div>
            </div>
            <label className="relative mt-3 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input ref={searchRef} type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE) }}
                onKeyDown={(e) => { if (e.key === 'Escape') { setQ(''); e.currentTarget.blur() } }}
                placeholder={active ? `Search ${active.name}` : 'Search all tools'} aria-label="Search tools"
                className="w-full rounded-lg border bg-background py-2 pl-9 pr-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden" />
              {q
                ? <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"><X className="size-4" /></button>
                : <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 text-xs text-muted-foreground sm:block">/</kbd>}
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {list}
            {moreCount > 0 && (
              <div className="p-3">
                <button type="button" onClick={() => setShown((n) => n + PAGE * 4)} className="w-full rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
                  Show {moreCount.toLocaleString('en-IN')} more
                </button>
              </div>
            )}
          </div>
        </div>
        {/* Right: live preview (desktop only) */}
        <div className={cn('sticky top-14 hidden min-w-0 flex-1 lg:block', PANE_H)}>
          {desktop && <PreviewPane r={selected} fav={fav} categoryName={selected ? catName(selected.category_id) : null} />}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
