// Order /resources categories by the share of their tools that open in the
// live preview (resources.embeddable = true), best first — so the first
// category a visitor sees mostly works. Ties: more previewable tools first.
//   node scripts/order-categories-by-preview.mjs [--write]
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const rows = []
for (let from = 0; ; from += 1000) {
  const { data, error } = await s.from('resources').select('category_id, embeddable').order('id').range(from, from + 999)
  if (error) throw error
  rows.push(...data)
  if (data.length < 1000) break
}
const { data: cats } = await s.from('resource_categories').select('id, name')
const stat = Object.fromEntries(cats.map((c) => [c.id, { ...c, total: 0, ok: 0 }]))
for (const r of rows) if (stat[r.category_id]) { stat[r.category_id].total++; if (r.embeddable === true) stat[r.category_id].ok++ }
const ranked = Object.values(stat).sort((a, b) => (b.ok / (b.total || 1)) - (a.ok / (a.total || 1)) || b.ok - a.ok)
ranked.forEach((c, i) => console.log(`${String(i + 1).padStart(2)}. ${c.name.padEnd(26)} ${String(Math.round(100 * c.ok / (c.total || 1))).padStart(3)}%  (${c.ok}/${c.total})`))
if (process.argv.includes('--write')) {
  for (const [i, c] of ranked.entries()) { const { error } = await s.from('resource_categories').update({ sort_order: (i + 1) * 10 }).eq('id', c.id); if (error) throw error }
  console.log('order saved')
}
