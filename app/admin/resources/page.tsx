import { listResourcesForAdmin, listCategoriesForAdmin, favoriteCounts } from '@/lib/admin/resources'
import { ResourcesManager } from '@/components/admin/resources-manager'

export default async function AdminResourcesPage() {
  const [resources, categories, favorites] = await Promise.all([listResourcesForAdmin(), listCategoriesForAdmin(), favoriteCounts()])

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-xl font-bold">Resources</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        The tools directory at /resources. Links are checked daily; dead ones are hidden from the site automatically.
      </p>
      <div className="mt-6">
        <ResourcesManager resources={resources} categories={categories} favorites={favorites} />
      </div>
    </main>
  )
}
