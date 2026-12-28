'use client'

import dynamic from 'next/dynamic'
import { useSyncExternalStore } from 'react'
import { Keyboard, Timer } from 'lucide-react'
import type { Locale } from '@/lib/types'
import { TypingTestApp } from './typing-test-app'

const Studio = dynamic(() => import('./typing-studio').then(m => m.TypingStudio))
function subscribe(update: () => void) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

export function TypingPage({ locale }: { locale: Locale }) {
  const studio = useSyncExternalStore(subscribe, () => location.hash === '#studio', () => false)
  const bn = locale === 'bn'
  const style = 'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold hover:text-primary aria-[current=page]:bg-card aria-[current=page]:text-primary aria-[current=page]:shadow-sm'
  return <>
    <nav aria-label={bn?'টাইপিং মোড':'Typing experience'} className="mx-auto mt-5 flex w-fit rounded-xl bg-muted p-1">
      <a className={style} aria-current={!studio?'page':undefined} href="#classic"><Timer size={16}/>{bn?'ক্লাসিক':'Classic'}</a>
      <a className={style} aria-current={studio?'page':undefined} href="#studio"><Keyboard size={17}/>{bn?'টাইপিং স্টুডিও':'Typing Studio'}</a>
    </nav>
    {studio ? <Studio locale={locale}/> : <TypingTestApp locale={locale}/>}
  </>
}
