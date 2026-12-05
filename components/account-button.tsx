'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { BookOpen, Heart, Keyboard, LayoutDashboard, LogOut, Trophy, UserRound } from 'lucide-react'
import Link from '@/components/hover-link'
import { openSignIn, useAccount } from '@/lib/account-state'
import type { Locale } from '@/lib/types'

// Header entry: signed in, the learner's avatar opens a small "My learning"
// menu (same pages as components/learning-nav.tsx, plus Sign out). Signed out,
// a small "Sign in" button that opens the sign-in modal. Renders nothing until
// the state is known, so there is no signed-out flash for signed-in visitors.
export function AccountButton({ locale }: { locale: Locale }) {
  const { status, user } = useAccount()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const bn = locale === 'bn'
  const p = bn ? '/bn' : ''

  // Close on navigation, outside click and Escape.
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      box.current?.querySelector<HTMLButtonElement>('button')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (status === 'unknown') return <span className="size-9 shrink-0" aria-hidden />

  if (status === 'signed-in' && user) {
    const label = bn ? 'আমার শেখা' : 'My learning'
    const items = [
      { href: `${p}/progress`, label: bn ? 'সারসংক্ষেপ' : 'Overview', icon: LayoutDashboard },
      { href: `${p}/progress/subjects`, label: bn ? 'বিষয়' : 'Subjects', icon: BookOpen },
      { href: `${p}/progress/badges`, label: bn ? 'ব্যাজ' : 'Badges', icon: Trophy },
    { href: `${p}/progress/typing`, label: bn ? 'টাইপিং' : 'Typing', icon: Keyboard },
      { href: '/resources#saved', label: bn ? 'সেভ করা টুল' : 'Saved tools', icon: Heart },
      { href: `${p}/account`, label: bn ? 'অ্যাকাউন্ট' : 'Account', icon: UserRound },
    ]
    const item = 'flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors hover:bg-muted'
    return (
      <div ref={box} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={label}
          aria-expanded={open}
          aria-haspopup="true"
          title={user.name ?? user.email ?? label}
          className="flex size-9 items-center justify-center rounded-full ring-primary/40 transition hover:ring-2 aria-expanded:ring-2"
        >
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- tiny remote avatar from Google/GitHub
            <img src={user.avatar} alt="" width={32} height={32} referrerPolicy="no-referrer" className="size-8 rounded-full object-cover" />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {(user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()}
            </span>
          )}
        </button>
        {open && (
          <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg">
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-semibold">{user.name ?? user.email}</p>
              {user.name && user.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
            </div>
            <div className="my-1 border-t" />
            <nav aria-label={label}>
              {items.map(({ href, label: text, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? 'page' : undefined} className={`${item} aria-[current=page]:font-medium aria-[current=page]:text-primary`}>
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  {text}
                </Link>
              ))}
            </nav>
            <div className="my-1 border-t" />
            <button
              type="button"
              className={item}
              onClick={async () => {
                setOpen(false)
                await (await import('@/lib/account')).signOut()
              }}
            >
              <LogOut className="size-4 text-muted-foreground" aria-hidden />
              {bn ? 'সাইন আউট' : 'Sign out'}
            </button>
          </div>
        )}
      </div>
    )
  }

  const label = bn ? 'সাইন ইন' : 'Sign in'
  return (
    <button type="button" onClick={openSignIn} aria-label={label} className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      <UserRound className="size-4" />
      <span className="hidden md:inline">{label}</span>
    </button>
  )
}
