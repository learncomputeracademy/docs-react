'use server'

import { getSearchIndex, getSidebarTree, getResources } from './content'
import { toDirectory } from './resources-directory'
import type { Locale } from './types'

// Fetched once per locale on CommandMenu mount, not per keystroke — cmdk's
// own fuzzy filter does the actual matching client-side. lib/tools-index.ts
// (a plain, no-'use server' module) is merged in on the client directly,
// since it's static data with no DB involved.
export async function searchIndexAction(locale: Locale) {
  return getSearchIndex(locale)
}

// Resources directory entries for the Ctrl+K search (only visible links;
// getResources drops dead ones). Fetched on first open, like the doc index.
// Descriptions are cut short: ~3,000 entries, and only the start is shown.
export async function resourcesSearchAction() {
  const rows = await getResources()
  const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }
  return rows.map((r) => ({ path: r.url, title: r.name, description: r.description?.slice(0, 80) ?? host(r.url) }))
}

// Every visible tool, in card shape, for the /resources search box and the
// Saved view. Loaded only when a visitor searches or opens Saved: the pages
// themselves carry just the cards they show.
export async function resourceIndexAction() {
  return toDirectory(await getResources())
}

// Same "first lesson" linking as the homepage subject cards — category
// index pages don't exist yet (see docs/PROGRESS.md), so a category in the
// command menu jumps straight to its first lesson.
export async function categoriesAction(locale: Locale) {
  const categories = await getSidebarTree(locale)
  return categories
    .filter(c => c.docs[0])
    .map(c => ({ slug: c.slug, title: c.title, firstPath: c.docs[0].path, count: c.docs.length }))
}
