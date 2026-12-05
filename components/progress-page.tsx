import { getSidebarTree } from '@/lib/content'
import { ProgressBadges, ProgressOverview, ProgressSubjects, ProgressTyping } from '@/components/badges'
import { LearningNav } from '@/components/learning-nav'
import type { Locale } from '@/lib/types'

export type ProgressView = 'overview' | 'subjects' | 'badges' | 'typing'

const TITLE: Record<ProgressView, { en: string; bn: string }> = {
  overview: { en: 'My progress', bn: 'আমার অগ্রগতি' },
  subjects: { en: 'My subjects', bn: 'আমার বিষয়' },
  badges: { en: 'My badges', bn: 'আমার ব্যাজ' },
  typing: { en: 'My typing', bn: 'আমার টাইপিং' },
}

export const progressTitle = (view: ProgressView, locale: Locale) => TITLE[view][locale]

// Shell for /progress, /progress/subjects, /progress/badges and /progress/typing (and /bn/…).
// The numbers and badges come from the visitor's own browser (client
// components); only the subject and lesson list is server data.
export async function ProgressPage({ locale, view = 'overview' }: { locale: Locale; view?: ProgressView }) {
  const categories = await getSidebarTree(locale)
  const subjects = categories.map((c) => ({
    slug: c.slug,
    title: c.title,
    paths: c.docs.map((d) => d.path),
    docs: view === 'subjects' ? c.docs.map((d) => ({ path: d.path, title: d.title })) : [],
  }))
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <LearningNav locale={locale} />
      <h1 className="text-3xl font-bold tracking-tight">{progressTitle(view, locale)}</h1>
      <div className="mt-8">
        {view === 'overview' && <ProgressOverview subjects={subjects} locale={locale} />}
        {view === 'subjects' && <ProgressSubjects subjects={subjects} locale={locale} />}
        {view === 'badges' && <ProgressBadges subjects={subjects} locale={locale} />}
        {view === 'typing' && <ProgressTyping locale={locale} />}
      </div>
    </main>
  )
}
