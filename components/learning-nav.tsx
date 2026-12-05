'use client'

import { usePathname } from 'next/navigation'
import { BookOpen, Heart, Keyboard, LayoutDashboard, Trophy, UserRound } from 'lucide-react'
import Link from '@/components/hover-link'
import { cn } from '@/lib/utils'
import type { Locale } from '@/lib/types'

// Shared tab bar for the "My learning" pages, so /progress, its sub-pages
// and /account read as one area. Saved tools live on /resources (no /bn
// version yet), so that tab always leaves the area.
export function LearningNav({ locale }: { locale: Locale }) {
  const pathname = usePathname()
  const p = locale === 'bn' ? '/bn' : ''
  const bn = locale === 'bn'
  const tabs = [
    { href: `${p}/progress`, label: bn ? 'সারসংক্ষেপ' : 'Overview', icon: LayoutDashboard },
    { href: `${p}/progress/subjects`, label: bn ? 'বিষয়' : 'Subjects', icon: BookOpen },
    { href: `${p}/progress/badges`, label: bn ? 'ব্যাজ' : 'Badges', icon: Trophy },
    { href: `${p}/progress/typing`, label: bn ? 'টাইপিং' : 'Typing', icon: Keyboard },
    { href: '/resources#saved', label: bn ? 'সেভ করা টুল' : 'Saved tools', icon: Heart },
    { href: `${p}/account`, label: bn ? 'অ্যাকাউন্ট' : 'Account', icon: UserRound },
  ]
  return (
    <div className="mb-8">
      <p className="text-sm font-medium text-muted-foreground">{bn ? 'আমার শেখা' : 'My learning'}</p>
      <nav aria-label={bn ? 'আমার শেখা' : 'My learning'} className="-mx-4 mt-2 overflow-x-auto overflow-y-hidden border-b px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    '-mb-px flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors',
                    active ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
