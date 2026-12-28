import { EditorStage } from './workshop'
import Link from '@/components/hover-link'
import { Compass, Database, Globe, Layers, Palette, Rocket, Zap, ArrowUpRight } from 'lucide-react'
import { getSidebarTree, getSiteSettings } from '@/lib/content'
import SpecularButton from '@/components/magic/specular-button'
import { CATEGORY_ICONS } from '@/lib/category-icons'
import { t } from '@/lib/i18n'
import type { Locale } from '@/lib/types'
import { HeroReveal } from '@/components/magic/hero-reveal'
import { AnimatedCode } from '@/components/magic/animated-code'
import { SUBJECT_GROUPS } from '@/lib/subject-groups'
import { CodeXml, CornerDownLeft } from 'lucide-react'
import { ContinueButton, ProgressLine, CategoryProgress } from '@/components/continue-learning'
import { SubjectFilter } from '@/components/subject-filter'
import { LearningPath } from '@/components/learning-path'
import { SNIPPETS } from '@/components/magic/animated-code-snippets'
import { tokenize } from '@/lib/shiki'

// One icon per subject group heading (2026-11-21 homepage refresh).
const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  start: Compass,
  design: Palette,
  web: Globe,
  backend: Database,
  launch: Rocket,
}

// SUBJECT_GROUPS now lives in lib/subject-groups.ts, shared with
// sidebar-nav.tsx (2026-09-02) so the homepage subject index and the doc
// sidebar always list categories in the same order under the same
// headers, rather than drifting apart as two hand-maintained copies.

// Optional per-locale text overrides from /admin/settings, layered on top
// of lib/i18n.ts's defaults — an empty/missing site_settings row (true
// today until an admin fills it in) changes nothing, so this can never
// blank out the homepage. Only the plain-text fields are overridable;
// feature-card and coming-soon icons stay hardcoded (CLAUDE.md §4 bans
// runtime icon loading, so there's no safe way to make icon choice
// admin-editable without it).
type HomeOverrides = Partial<{
  heroTitle1: string
  heroTitle2: string
  heroSub: string
  aboutBandTitle: string
  aboutBandBody: string
}>

export async function HomeContent({ locale, part }: { locale: Locale; part?: number }) {
  const Page = part ? "div" : "main"
  const [categories, settings, codeTokens] = await Promise.all([
    getSidebarTree(locale),
    getSiteSettings('home'),
    Promise.all(SNIPPETS.map((s) => tokenize(s.code, s.lang))),
  ])
  const firstLesson = categories.find(c => c.slug === 'basics')?.docs[0] ?? categories[0]?.docs[0]
  const totalLessons = categories.reduce((sum, c) => sum + c.docs.length, 0)
  const s = t(locale)
  const override = (settings[locale] ?? {}) as HomeOverrides
  // || not ?? — the settings form always sends a string (possibly ''), and
  // an empty override means "cleared, use the default," never "show blank."
  const heroTitle1 = override.heroTitle1 || s.heroTitle1
  const heroTitle2 = override.heroTitle2 || s.heroTitle2
  const heroSub = override.heroSub || s.heroSub
  const aboutBandTitle = override.aboutBandTitle || s.aboutBandTitle
  const aboutBandBody = override.aboutBandBody || s.aboutBandBody
  const prefix = locale === 'bn' ? '/bn' : ''

  const byslug = new Map(categories.map(c => [c.slug, c]))
  // Any category not accounted for by SUBJECT_GROUPS still ships — appended
  // as its own trailing group — rather than silently vanishing from the
  // homepage the next time a category is added and this list isn't updated.
  const grouped = new Set<string>(SUBJECT_GROUPS.flatMap(g => g.slugs))
  const ungrouped = categories.filter(c => !grouped.has(c.slug) && c.docs.length > 0)

  return (
    <Page className="flex-1">
      {(!part || part === 1) && <section className="orbit-hero relative overflow-hidden border-b lg:flex lg:min-h-[78svh] lg:items-center">
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <HeroReveal>
            <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              <Zap className="size-3.5" aria-hidden />
              {s.heroPill}
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              {heroTitle1}<span className="text-primary">{heroTitle2}</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">{heroSub}</p>
            {firstLesson && (
              <div className="mt-8">
                <div className="flex flex-wrap items-center gap-3">
                  <ContinueButton startHref={`${prefix}/${firstLesson.path}`} prefix={prefix} locale={locale} />
                  <SpecularButton href="#subjects" size="sm" radius={12} tint="var(--card)" tintOpacity={0.9} textColor="var(--foreground)" intensity={1.5} idleIntensity={0.6} thickness={1.6} className="min-h-11 font-semibold">
                    {s.browseSubjects}
                  </SpecularButton>
                </div>
                <ProgressLine paths={categories.flatMap((c) => c.docs.map((d) => d.path))} subjectTitles={Object.fromEntries(categories.map((c) => [c.slug, c.title]))} prefix={prefix} locale={locale} fallback={s.freeLessonsSubjects(totalLessons, categories.length)} />
              </div>
            )}
          </HeroReveal>

          {/* Was `hidden lg:block` — mobile visitors never saw the one
              element that demonstrates the product (design critique
              2026-08-06, Casey persona). Visible at every width now. */}
          <EditorStage>
            <AnimatedCode tokens={codeTokens} bn={locale === 'bn'} />
          </EditorStage>
        </div>
      </section>}

      {(!part || part === 2) && <LearningPath locale={locale} titles={new Map(categories.filter((c) => c.docs.length > 0).map((c) => [c.slug, c.title]))} />}

      {(!part || part === 3) && <section id="subjects" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="home-index">
              {s.subjectsEyebrow}
            </span>
            <h2 className="home-heading">
              {s.subjectsTitleA}
            </h2>
          </div>
          <SubjectFilter placeholder={s.searchSubjects(categories.filter((c) => c.docs.length > 0).length)} emptyText={s.noSubjectMatch} />
        </div>

        <div className="mt-10 subject-list">
          {SUBJECT_GROUPS.map((group) => {
            const items = group.slugs.map(slug => byslug.get(slug)).filter((c): c is NonNullable<typeof c> => !!c && c.docs.length > 0)
            if (items.length === 0) return null
            return (
              <SubjectGroup key={group.key} groupKey={group.key} label={group.label[locale]} items={items} prefix={prefix} s={s} />
            )
          })}
          {ungrouped.length > 0 && (
            <SubjectGroup groupKey="more" label={locale === 'bn' ? 'আরও' : 'More'} items={ungrouped} prefix={prefix} s={s} />
          )}
        </div>
      </section>}

      {(!part || part === 4) && <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="academy-panel">
          <div className="relative z-10 max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{aboutBandTitle}</h2>
            <p className="mt-5 leading-7 text-zinc-300">{aboutBandBody}</p>
            <a href="https://learncomputer.in" className="mt-7 inline-flex items-center gap-3 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-black hover:bg-orange-400">{s.aboutBandCta}<ArrowUpRight size={18}/></a>
          </div>
          <div className="academy-keys" aria-hidden="true">
            <span><CodeXml size={46}/></span><span><CornerDownLeft size={48}/></span>
          </div>
        </div>
      </section>}
    </Page>
  )
}

type PanelItem = { id: string; slug: string; title: string; docs: { path: string }[] }

function SubjectGroup({ groupKey, label, items, prefix, s }: {
  groupKey: string
  label: string
  items: PanelItem[]
  prefix: string
  s: ReturnType<typeof t>
}) {
  const GroupIcon = GROUP_ICONS[groupKey] ?? Layers
  return (
    <div data-subject-group id={`group-${groupKey}`} className="subject-block scroll-mt-24">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <GroupIcon className="size-5 text-primary" aria-hidden />
        {label}
      </h3>
      <div className="catalogue">
        {items.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.slug]
          return (
            <div key={cat.id} data-subject={`${cat.title} ${cat.slug}`.toLowerCase()}>
                <Link
                  href={`${prefix}/${cat.slug}`}
                  className="subject-link group flex h-full items-center gap-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary sm:size-11">
                    {Icon && <Icon className="size-5 sm:size-6" />}
                  </span>
                  <span className="min-w-0">
                    <span className="text-sm font-semibold leading-snug group-hover:text-primary">{cat.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      <CategoryProgress paths={cat.docs.map((d) => d.path)} label={cat.docs.length === 1 ? s.lesson : s.lessons} />
                    </span>
                  </span>
                  <ArrowUpRight className="ml-auto size-4 text-muted-foreground group-hover:text-primary"/>
                </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}
