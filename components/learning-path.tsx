import { ArrowDownRight, CodeXml, Database, Monitor, PenTool, Rocket } from 'lucide-react'
import { SUBJECT_GROUPS } from '@/lib/subject-groups'
import type { Locale } from '@/lib/types'

const icons = { start: Monitor, design: PenTool, web: CodeXml, backend: Database, launch: Rocket }

export function LearningPath({ locale, titles }: { locale: Locale; titles: Map<string, string> }) {
  const bn = locale === 'bn'
  const steps = SUBJECT_GROUPS.filter(group => group.slugs.some(slug => titles.has(slug)))
  if (!steps.length) return null

  return (
    <section className="study-path border-b">
      <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="home-index">{bn ? 'শেখার পথ' : 'Learning path'}</p>
            <h2 className="home-heading">{bn ? 'ধাপে ধাপে ' : 'Learn, one step '}<span>{bn ? 'শিখুন।' : 'at a time.'}</span></h2>
          </div>
          <a className="inline-flex items-center gap-2 text-sm font-medium hover:text-primary" href={bn ? '/' : '/bn'} lang={bn ? 'en' : 'bn'}>
            {bn ? 'Learn in English' : 'বাংলায় শিখুন'} <ArrowDownRight size={16}/>
          </a>
        </div>
        <ol className="key-rack">
          {steps.map(({key, label, slugs}, index) => {
            const Icon = icons[key]
            return (
            <li key={key}>
              <a href={`#group-${key}`} className="path-key">
                <span className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold">0{index+1}</span>
                  <ArrowDownRight size={17}/>
                </span>
                <span className="key-glyph"><Icon size={34} strokeWidth={1.65}/></span>
                <strong>{label[locale]}</strong>
                <span className="text-xs leading-5 opacity-80">{slugs.map(slug => titles.get(slug)).filter(Boolean).slice(0,3).join(', ')}</span>
              </a>
            </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
