import type { Metadata } from 'next'
import { ProgressPage, progressTitle } from '@/components/progress-page'

// Personal page: everything on it comes from the visitor's own browser.
export const metadata: Metadata = {
  title: progressTitle('typing', 'en'),
  robots: { index: false, follow: true },
}

export default function Page() {
  return <ProgressPage locale="en" view="typing" />
}
