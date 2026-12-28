import { notFound } from 'next/navigation'

export const metadata = { robots: { index: false, follow: false } }

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  if (process.env.NODE_ENV !== 'development') notFound()
  const { version } = await params
  if (/^m[1-4]{4}$/.test(version)) {
    const { Mix } = await import('@/components/preview/mix')
    return <Mix version={version} locale="bn" />
  }
  if (!['v2', 'v3', 'v4'].includes(version)) notFound()
  const { Designs } = await import('@/components/preview/designs')
  return <Designs version={version} locale="bn" />
}
