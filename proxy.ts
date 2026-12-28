import { NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import type { NextRequest } from 'next/server'
import { categorySlugExists, isPublishedDocPath } from '@/lib/content'

// Re-added for Stage 7 (deleted in session 11 — its only job then was an
// x-locale header, replaced by client-side lang correction). This time
// scoped to /admin only: a dynamic API touched here doesn't affect route
// static-ness the way one in the ROOT LAYOUT does (D-18's headers() bug) —
// but keep the matcher tight anyway and verify `next build` still shows
// ●/○ on every public route after any change here.
//
// auth.getUser() (not getSession()) — it revalidates the token against
// Supabase's auth server instead of trusting a cookie-only session, which
// is what Supabase's own docs call out as required in middleware.
//
// D-37: role/status now come from `profiles`, not the JWT's app_metadata.
// A blocked user's JWT stays technically valid for up to an hour, but this
// query hits the live table every request — blocking takes effect on
// their very next navigation, not on token refresh.
const ADMIN_ONLY_PREFIXES = ['/admin/categories', '/admin/settings', '/admin/users', '/admin/activity', '/admin/trash', '/admin/menu', '/admin/notes']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (process.env.NODE_ENV === 'development' && /^\/(bn\/)?preview\/(?:v[234]|m[1-4]{4})$/.test(pathname)) return NextResponse.next()
  if (!pathname.startsWith('/admin')) return checkDocPath(request, pathname)

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  let role: 'admin' | 'editor' | null = null
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role, status').eq('id', user.id).single()
    if (profile?.status === 'active') role = profile.role as 'admin' | 'editor'
  }
  const isLoginPage = request.nextUrl.pathname === '/admin/login'

  if (!role && !isLoginPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin/login'
    return NextResponse.redirect(url)
  }
  if (role && isLoginPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    return NextResponse.redirect(url)
  }
  if (role === 'editor' && ADMIN_ONLY_PREFIXES.some((p) => request.nextUrl.pathname.startsWith(p))) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    return NextResponse.redirect(url)
  }

  return response
}

// O-21: [category]/[slug] uses generateStaticParams without dynamicParams
// = false, so an unlisted slug's on-demand render gets cached as a real
// 200 instead of 404 (known Next.js App Router limitation, matches
// vercel/next.js#63483 — reproduced locally and on the live deploy).
// dynamicParams=false would fix the status but 404 a lesson published
// after the last build; force-dynamic would fix it but hits Supabase on
// every request, including bots, which is exactly what the free-tier
// "never SSR a doc page" guardrail (CLAUDE.md §4) forbids. This instead
// rides the same getSidebarTree() cache every category layout already
// reads — now split into per-category `sidebar:<slug>` tags (2026-08-19)
// but getSidebarTree() itself still merges the full tree the same way, so
// this check is unaffected — so a genuinely invalid slug gets
// rewritten to a path with no matching route, which forces Next's normal
// (correctly-statused) not-found flow instead of the static-fallback one.
// path ("css/intro") → expiry time. Per server instance, lost on cold start.
// ponytail: plain Map with clear-when-full; ~1,300 real paths (EN only —
// the key is locale-independent), so the cap is never reached in practice.
const knownDocs = new Map<string, number>()
const KNOWN_DOCS_TTL_MS = 10 * 60 * 1000
const KNOWN_DOCS_MAX = 5000

async function checkDocPath(request: NextRequest, pathname: string): Promise<NextResponse> {
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/')) return NextResponse.next()

  const isBn = pathname === '/bn' || pathname.startsWith('/bn/')
  const segments = (isBn ? pathname.slice(3) : pathname).split('/').filter(Boolean)
  // 'tools' and 'typing-test' are the literal top-level routes with real
  // 2-segment children (/tools/grid, /typing-test/lessons) — Next resolves
  // them before ever reaching [category]/[slug], so they never need the
  // lookup below. Everything else 2-segment funnels through that dynamic
  // route, real category or not, which is exactly the shape this bug
  // affects — caught live: /typing-test/lessons rewrote to __404__ because
  // 'typing-test' isn't a real category and wasn't in this exemption list
  // (D-134's own new nested route hit the exact gotcha this comment
  // already documented for 'tools', just before a second such route existed).
  // 'resources' joined 2026-12-05 with /resources/<category> (migration 015),
  // /progress/subjects, /progress/badges and (later) /progress/typing; only
  // those, so any other /progress/<x> still gets a real 404.
  const progressPage = segments[0] === 'progress' && ['subjects', 'badges', 'typing'].includes(segments[1])
  if (segments.length === 2 && !progressPage && !['tools', 'typing-test', 'resources'].includes(segments[0])) {
    const [category, slug] = segments
    // 2026-11-12: a path already confirmed as a published lesson is
    // remembered in this server instance for 10 minutes, so repeat hits
    // (most traffic, and nearly all bot traffic) cost zero cache reads.
    // The two reads below were ~2 ISR reads per lesson request — the bulk
    // of the 1.8M / 1M ISR Reads behind the Nov 2026 Vercel pause.
    // Only "yes" answers are remembered: an unknown path is always
    // re-checked, so a lesson published a second ago is never 404'd.
    // Cost: an unpublished lesson stays reachable here for up to 10
    // minutes on a warm instance.
    const key = `${category}/${slug}`
    const now = Date.now()
    if ((knownDocs.get(key) ?? 0) > now) return NextResponse.next()
    // 2026-09-15: was getSidebarTree() (26 cache reads, and locale-
    // duplicated) just to answer this one yes/no question — see
    // lib/content.ts's comment on these two. Locale-independent: a doc's
    // published status doesn't change between /path and /bn/path.
    const [catOk, docOk] = await Promise.all([categorySlugExists(category), isPublishedDocPath(`${category}/${slug}`)])
    if (!catOk || !docOk) {
      return NextResponse.rewrite(new URL('/__404__', request.url))
    }
    if (knownDocs.size >= KNOWN_DOCS_MAX) knownDocs.clear()
    knownDocs.set(key, now + KNOWN_DOCS_TTL_MS)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/:category/:slug', '/bn/:category/:slug'],
}
