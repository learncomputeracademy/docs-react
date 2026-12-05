import { ResourceDirectory } from '@/components/resources/resource-directory'
import { buildAlternates } from '@/lib/seo'
import { directoryData } from './data'

export const metadata = {
  title: 'Free Tools and Resources',
  description: 'Thousands of hand-picked tools for web design and development: colors, fonts, icons, stock photos, mockups, AI tools, Figma and Notion resources, and more.',
  alternates: buildAlternates('/resources', '/resources'),
}

export default async function ResourcesPage() {
  const page = (await directoryData(null))!
  return <ResourceDirectory page={page} activeSlug={null} />
}
