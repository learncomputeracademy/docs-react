import { getResourceCategories, getResources } from '@/lib/content'
import { buildDirectoryPage } from '@/lib/resources-directory'

// Each page carries only the cards it shows (getResources already drops dead
// / off-site links). Search and Saved load the full list on demand.
export async function directoryData(activeSlug: string | null) {
  const [categories, rows] = await Promise.all([getResourceCategories(), getResources()])
  const active = activeSlug ? categories.find((c) => c.slug === activeSlug) ?? null : null
  if (activeSlug && !active) return null
  return buildDirectoryPage(categories, rows, active?.id ?? null, Date.now())
}
