import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ResourceDirectory } from '@/components/resources/resource-directory'
import { getResourceCategories } from '@/lib/content'
import { buildAlternates } from '@/lib/seo'
import { directoryData } from '../data'

export async function generateStaticParams() {
  return (await getResourceCategories()).map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const category = (await getResourceCategories()).find((c) => c.slug === slug)
  if (!category) return {}
  return {
    title: `${category.name}: Free Tools`,
    description: `Hand-picked free ${category.name.toLowerCase()} tools and resources for students and web developers.`,
    alternates: buildAlternates(`/resources/${slug}`, `/resources/${slug}`),
  }
}

export default async function ResourceCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await directoryData(slug)
  if (!page) notFound()
  return <ResourceDirectory page={page} activeSlug={slug} />
}
