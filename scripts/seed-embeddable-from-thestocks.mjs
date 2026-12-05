// For resources our own check could not decide (embeddable is null, usually
// bot-protected sites), use thestocks.im's per-site `iframeEnabled` flag from
// their library.json (used with the owner's permission, 2026-12-05).
// Only fills nulls: a definite answer from scripts/check-embeddable.mjs wins.
//   node scripts/seed-embeddable-from-thestocks.mjs
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const key = (u) => { try { const p = new URL(u); return (p.hostname.replace(/^www\./, '') + p.pathname.replace(/\/+$/, '')).toLowerCase() } catch { return null } }

const res = await fetch('https://thestocks.im/data/library.json', { headers: { 'user-agent': 'Mozilla/5.0' } })
const library = await res.json()
const allowed = new Set()
for (const cat of library) for (const s of cat.sources) if (s.iframeEnabled) {
  for (const u of [s.url, s.featuredDisplayUrl]) { const k = u && key(u); if (k) allowed.add(k) }
}

const rows = []
for (let from = 0; ; from += 1000) {
  const { data, error } = await supabase.from('resources').select('id, url').is('embeddable', null).order('id').range(from, from + 999)
  if (error) throw error
  rows.push(...data)
  if (data.length < 1000) break
}
let set = 0
for (const r of rows) {
  if (!allowed.has(key(r.url))) continue
  const { error } = await supabase.from('resources').update({ embeddable: true }).eq('id', r.id)
  if (error) throw error
  set++
}
console.log(`${rows.length} undecided rows; ${set} marked embeddable from thestocks.im flags, ${rows.length - set} left undecided (shown as a card with "Try preview anyway")`)
