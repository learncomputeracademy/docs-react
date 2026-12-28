'use client'

import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { SiteHeader } from './site-header'
import { SiteFooter } from './site-footer'
import { AccountSync } from './account-sync'
import { SignInHost } from './sign-in-host'
import type { NavNode } from '@/lib/content'

const DesignDock = process.env.NODE_ENV === 'development'
  ? dynamic(() => import('./preview/dock'), { ssr: false })
  : null

// The admin panel is a separate application surface with its own sidebar
// chrome (AdminChrome) — the public marketing header/footer (home logo,
// language switcher, theme toggle aimed at readers) don't belong there,
// and were eating into the admin sidebar's full-viewport-height layout.
// Client-side pathname check, not a second root layout via route groups —
// far less restructuring for the same result, and (like AdminChrome)
// carries none of D-18's SSR-poisoning risk since it never touches
// headers()/cookies(), just the client-only usePathname() hook.
export function SiteChrome({
  navItems,
  logoLightUrl,
  logoDarkUrl,
  children,
}: {
  navItems: NavNode[]
  logoLightUrl: string
  logoDarkUrl: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  if (pathname.startsWith('/admin')) return children

  return (
    <>
      <SiteHeader navItems={navItems} logoLightUrl={logoLightUrl} logoDarkUrl={logoDarkUrl} />
      {children}
      {DesignDock && /^\/(bn\/)?preview\/(?:v[234]|m[1-4]{4})$/.test(pathname) && <DesignDock key={pathname} />}
      {/* /resources is a full-screen, three-pane app (list + live preview):
          a footer below it would make the page scroll under the panes. */}
      {!pathname.startsWith('/resources') && <SiteFooter />}
      <AccountSync />
      <SignInHost logoLightUrl={logoLightUrl} logoDarkUrl={logoDarkUrl} />
    </>
  )
}
