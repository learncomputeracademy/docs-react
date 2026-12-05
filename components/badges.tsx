'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Circle, Flame, GraduationCap, Lock, PlayCircle, Sparkles, Target, Trophy } from 'lucide-react'
import Link from '@/components/hover-link'
import { cn } from '@/lib/utils'
import { computeBadges, type Badge, type BadgeKind, type Subject } from '@/lib/badges'
import { PASS_RATIO, useCompleted, useContinueTarget, useQuizResults, useStreak, useXp } from '@/lib/progress'
import type { Locale } from '@/lib/types'
import { TypingProgress } from '@/components/typing-progress'
import { openSignIn, useAccount } from '@/lib/account-state'

const ICON: Record<BadgeKind, typeof BookOpen> = { lessons: BookOpen, quiz: Target, streak: Flame, xp: Sparkles, subject: GraduationCap }
const TONE: Record<BadgeKind, string> = {
  lessons: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  quiz: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  streak: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  xp: 'bg-primary/15 text-primary',
  subject: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
}

export function useBadges(subjects: Subject[], locale: Locale): Badge[] {
  const completed = useCompleted()
  const quizzes = useQuizResults()
  const { best } = useStreak()
  const xp = useXp()
  return computeBadges({ completed, quizzes, bestStreak: best, xp, subjects }, locale)
}

export function BadgeIcon({ badge, size = 'md' }: { badge: Badge; size?: 'md' | 'lg' }) {
  const Icon = badge.earned ? ICON[badge.kind] : Lock
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        size === 'lg' ? 'size-14' : 'size-11',
        badge.earned ? TONE[badge.kind] : 'bg-muted text-muted-foreground',
      )}
      aria-hidden
    >
      <Icon className={size === 'lg' ? 'size-7' : 'size-5'} />
    </span>
  )
}

const SEEN_KEY = 'lca-badges-seen-v1'
const noopSubscribe = () => () => {}

// Shows "Badge unlocked" for badges earned during this visit. On the very
// first run it records everything already earned silently, so existing
// learners aren't hit with a burst of old badges.
export function BadgeWatcher({ subjects, locale }: { subjects: Subject[]; locale: Locale }) {
  const badges = useBadges(subjects, locale)
  const earnedIds = badges.filter((b) => b.earned).map((b) => b.id).join(',')
  const [toast, setToast] = useState<Badge | null>(null)
  // The hydration render uses the stores' empty server snapshot; comparing
  // that against "seen" would wipe it and re-announce every badge.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false)

  useEffect(() => {
    if (!hydrated) return
    let seen: string[] | null = null
    try {
      const raw = localStorage.getItem(SEEN_KEY)
      seen = raw ? (JSON.parse(raw) as string[]) : null
    } catch {}
    const earned = earnedIds ? earnedIds.split(',') : []
    const fresh = seen ? earned.filter((id) => !seen.includes(id)) : []
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(earned))
    } catch {}
    if (!fresh.length) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to a change in browser-stored progress
    setToast(badges.find((b) => b.id === fresh[0]) ?? null)
    const id = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- earnedIds is the real dependency; badges is rebuilt every render
  }, [earnedIds, hydrated])

  if (!toast) return null
  return createPortal(
    <a
      href={locale === 'bn' ? '/bn/progress' : '/progress'}
      role="status"
      className="animate-celebrate-in fixed inset-x-0 bottom-20 z-50 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-full border bg-background/95 py-2 pl-2 pr-5 shadow-lg backdrop-blur-md md:bottom-8"
    >
      <span className="animate-check-pop">
        <BadgeIcon badge={toast} />
      </span>
      <span className="text-sm">
        <span className="block text-xs text-muted-foreground">{locale === 'bn' ? 'নতুন ব্যাজ' : 'Badge unlocked'}</span>
        <span className="font-semibold">{toast.name}</span>
      </span>
    </a>,
    document.body,
  )
}

// /progress and its sub-pages (2026-12-05 split): Overview, Subjects, Badges.
// All three read the visitor's own browser stores; the server only sends the
// subject and lesson list.

export type SubjectWithDocs = Subject & { docs: { path: string; title: string }[] }

function useStats(subjects: Subject[], locale: Locale) {
  const badges = useBadges(subjects, locale)
  const completed = useCompleted()
  const quizzes = useQuizResults()
  const passed = Object.values(quizzes).filter((q) => q.total > 0 && q.best / q.total >= PASS_RATIO).length
  return { badges, completed, quizzes, passed }
}

export function ProgressOverview({ subjects, locale }: { subjects: Subject[]; locale: Locale }) {
  const { badges, completed, passed } = useStats(subjects, locale)
  const xp = useXp()
  const { count, best } = useStreak()
  const target = useContinueTarget()
  const bn = locale === 'bn'
  const prefix = bn ? '/bn' : ''
  const signedIn = useAccount().status === 'signed-in'

  const totalLessons = subjects.reduce((n, x) => n + x.paths.length, 0)
  const pct = totalLessons ? Math.round((completed.size / totalLessons) * 100) : 0
  const stats = [
    { icon: BookOpen, tone: TONE.lessons, label: bn ? 'শেষ করা পাঠ' : 'Lessons finished', value: completed.size },
    { icon: Target, tone: TONE.quiz, label: bn ? 'পাস করা কুইজ' : 'Quizzes passed', value: passed },
    { icon: Sparkles, tone: TONE.xp, label: 'XP', value: xp },
    { icon: Flame, tone: TONE.streak, label: bn ? 'দিনের ধারা' : 'Day streak', value: count, note: bn ? `সেরা ${best}` : `best ${best}` },
  ]
  const earned = badges.filter((b) => b.earned)
  // The three unearned badges closest to being earned.
  const nextBadges = badges.filter((b) => !b.earned).sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 3)
  // Subjects in progress, most complete first.
  const started = subjects
    .map((x) => ({ ...x, done: x.paths.filter((path) => completed.has(path)).length }))
    .filter((x) => x.done > 0 && x.done < x.paths.length)
    .sort((a, b) => b.done / b.paths.length - a.done / a.paths.length)
    .slice(0, 4)

  return (
    <div className="space-y-12">
      {/* Ring for the whole syllabus + four stat tiles */}
      <div className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-5">
            <Ring pct={pct} />
            <div>
              <p className="text-sm text-muted-foreground">{bn ? 'পুরো সিলেবাস' : 'Whole syllabus'}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {completed.size}/{totalLessons} {bn ? 'পাঠ' : 'lessons'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {earned.length}/{badges.length} {bn ? 'ব্যাজ' : 'badges'}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label} className="rounded-2xl border bg-background/60 p-4 backdrop-blur">
                <span className={cn('flex size-9 items-center justify-center rounded-xl', x.tone)}>
                  <x.icon className="size-4.5" aria-hidden />
                </span>
                <dd className="mt-3 text-3xl font-bold tabular-nums">{x.value}</dd>
                <dt className="mt-0.5 text-xs text-muted-foreground">
                  {x.label}
                  {x.note && <span className="tabular-nums"> · {x.note}</span>}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {target && (
        <Link href={`${prefix}/${target.path}`} className="group flex items-center gap-4 rounded-2xl border bg-card p-5 transition hover:border-primary/50">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <PlayCircle className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-muted-foreground">{bn ? 'যেখানে থেমেছিলেন সেখান থেকে চালিয়ে যান' : 'Continue where you left off'}</span>
            <span className="block truncate font-semibold">{target.title}</span>
          </span>
          <ArrowRight className="size-5 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
        </Link>
      )}

      {started.length > 0 && (
        <section>
          <SectionTitle icon={GraduationCap} more={{ href: `${prefix}/progress/subjects`, label: bn ? 'সব বিষয়' : 'All subjects' }}>
            {bn ? 'চলতি বিষয়' : 'In progress'}
          </SectionTitle>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {started.map((x) => (
              <li key={x.slug}>
                <Link href={`${prefix}/progress/subjects#${x.slug}`} className="block rounded-2xl border bg-card p-4 transition hover:border-primary/50">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium">{x.title}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{x.done}/{x.paths.length}</span>
                  </span>
                  <Bar pct={Math.round((x.done / x.paths.length) * 100)} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nextBadges.length > 0 && (
        <section>
          <SectionTitle icon={Trophy} more={{ href: `${prefix}/progress/badges`, label: bn ? 'সব ব্যাজ' : 'All badges' }}>
            {bn ? 'পরের ব্যাজ' : 'Next badges'}
          </SectionTitle>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {nextBadges.map((b) => (
              <BadgeRow key={b.id} badge={b} />
            ))}
          </ul>
        </section>
      )}

      <TypingProgress locale={locale} compact />

      <SyncNote signedIn={signedIn} bn={bn} />
    </div>
  )
}

export function ProgressTyping({ locale }: { locale: Locale }) {
  const signedIn = useAccount().status === 'signed-in'
  return (
    <div className="space-y-12">
      <TypingProgress locale={locale} />
      <SyncNote signedIn={signedIn} bn={locale === 'bn'} />
    </div>
  )
}

export function ProgressBadges({ subjects, locale }: { subjects: Subject[]; locale: Locale }) {
  const { badges } = useStats(subjects, locale)
  const bn = locale === 'bn'
  const signedIn = useAccount().status === 'signed-in'
  const earned = badges.filter((b) => b.earned)
  // Earned first, then the ones closest to being earned.
  const fixed = badges
    .filter((b) => b.kind !== 'subject')
    .sort((a, b) => Number(b.earned) - Number(a.earned) || b.have / b.need - a.have / a.need)
  const subjectBadges = badges
    .filter((b) => b.kind === 'subject')
    .sort((a, b) => b.have / b.need - a.have / a.need)

  return (
    <div className="space-y-12">
      <p className="text-muted-foreground tabular-nums">
        {bn ? `${badges.length}টির মধ্যে ${earned.length}টি ব্যাজ পেয়েছেন।` : `You have earned ${earned.length} of ${badges.length} badges.`}
      </p>
      <section>
        <SectionTitle icon={Trophy}>{bn ? 'অগ্রগতির ব্যাজ' : 'Progress badges'}</SectionTitle>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fixed.map((b) => (
            <BadgeRow key={b.id} badge={b} />
          ))}
        </ul>
      </section>
      <section>
        <SectionTitle icon={GraduationCap}>{bn ? 'বিষয়ের ব্যাজ' : 'Subject badges'}</SectionTitle>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjectBadges.map((b) => (
            <BadgeRow key={b.id} badge={b} />
          ))}
        </ul>
      </section>
      <SyncNote signedIn={signedIn} bn={bn} />
    </div>
  )
}

// Every subject with its lessons ticked off and each quiz's best score.
export function ProgressSubjects({ subjects, locale }: { subjects: SubjectWithDocs[]; locale: Locale }) {
  const { completed, quizzes } = useStats(subjects, locale)
  const bn = locale === 'bn'
  const prefix = bn ? '/bn' : ''
  const signedIn = useAccount().status === 'signed-in'
  // Best score per lesson across that lesson's quizzes (key: "<path>#<blockId>").
  const quizByPath: Record<string, { best: number; total: number }> = {}
  for (const [key, r] of Object.entries(quizzes)) {
    const path = key.split('#')[0]
    const prev = quizByPath[path]
    if (!prev || r.best / r.total > prev.best / prev.total) quizByPath[path] = { best: r.best, total: r.total }
  }
  const rows = subjects
    .filter((x) => x.docs.length)
    .map((x) => ({ ...x, done: x.docs.filter((d) => completed.has(d.path)).length }))
  // Started subjects first (most complete first), then the rest in syllabus order.
  const ordered = [
    ...rows.filter((x) => x.done).sort((a, b) => b.done / b.docs.length - a.done / a.docs.length),
    ...rows.filter((x) => !x.done),
  ]

  return (
    <div className="space-y-3">
      {ordered.map((x) => {
        const pct = Math.round((x.done / x.docs.length) * 100)
        return (
          <details key={x.slug} id={x.slug} className="group scroll-mt-20 rounded-2xl border bg-card open:shadow-sm">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 p-4 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{x.title}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {x.done}/{x.docs.length} · {pct}%
                  </span>
                </span>
                <Bar pct={pct} />
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden />
            </summary>
            <ol className="border-t px-2 py-2">
              {x.docs.map((d) => {
                const done = completed.has(d.path)
                const q = quizByPath[d.path]
                const qPassed = q && q.best / q.total >= PASS_RATIO
                return (
                  <li key={d.path}>
                    <Link href={`${prefix}/${d.path}`} className="flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm hover:bg-muted">
                      {done ? (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label={bn ? 'শেষ' : 'Done'} />
                      ) : (
                        <Circle className="size-4 shrink-0 text-muted-foreground/50" aria-label={bn ? 'বাকি' : 'Not done'} />
                      )}
                      <span className={cn('min-w-0 flex-1 truncate', !done && 'text-muted-foreground')}>{d.title}</span>
                      {q && (
                        <span
                          className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs tabular-nums', qPassed ? TONE.quiz : 'bg-muted text-muted-foreground')}
                          title={bn ? 'কুইজের সেরা স্কোর' : 'Best quiz score'}
                        >
                          {bn ? 'কুইজ' : 'Quiz'} {q.best}/{q.total}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ol>
          </details>
        )
      })}
      <div className="pt-6">
        <SyncNote signedIn={signedIn} bn={bn} />
      </div>
    </div>
  )
}

function Bar({ pct }: { pct: number }) {
  return (
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </span>
  )
}

function SyncNote({ signedIn, bn }: { signedIn: boolean; bn: boolean }) {
  if (signedIn) {
    return (
      <p className="text-xs text-muted-foreground">
        {bn
          ? 'আপনার অগ্রগতি আপনার অ্যাকাউন্টে সেভ আছে আর যে ডিভাইসেই সাইন ইন করুন সেখানে মিলে থাকে।'
          : 'Your progress is saved to your account and kept in step on every device you sign in on.'}
      </p>
    )
  }
  return (
    <p className="text-xs text-muted-foreground">
      {bn ? 'আপনার অগ্রগতি শুধু এই ব্রাউজারে সংরক্ষিত থাকে। ' : 'Your progress is saved in this browser only. '}
      <button type="button" onClick={openSignIn} className="font-medium text-primary underline-offset-4 hover:underline">
        {bn ? 'সব ডিভাইসে রাখতে সাইন ইন করুন' : 'Sign in to keep it on every device'}
      </button>
    </p>
  )
}

function SectionTitle({ icon: Icon, children, more }: { icon: typeof BookOpen; children: React.ReactNode; more?: { href: string; label: string } }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Icon className="size-4.5" aria-hidden />
        </span>
        {children}
      </h2>
      {more && (
        <Link href={more.href} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          {more.label} →
        </Link>
      )}
    </div>
  )
}

function Ring({ pct }: { pct: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-muted" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-primary transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums">{pct}%</span>
    </div>
  )
}

function BadgeRow({ badge }: { badge: Badge }) {
  const pct = Math.round((badge.have / badge.need) * 100)
  return (
    <li className={cn('flex items-center gap-3 rounded-2xl border p-3 transition', badge.earned ? 'bg-gradient-to-br from-primary/10 to-card shadow-sm' : 'border-dashed bg-card/50')}>
      <BadgeIcon badge={badge} />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-medium', !badge.earned && 'text-muted-foreground')}>{badge.name}</p>
        <p className="truncate text-xs text-muted-foreground">{badge.desc}</p>
        {!badge.earned && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">
              {badge.have}/{badge.need}
            </span>
          </div>
        )}
      </div>
    </li>
  )
}
