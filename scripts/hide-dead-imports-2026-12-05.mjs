// One-off: check every resource still marked link_status 'unchecked' (the
// thestocks.im import) and hide the clearly dead ones right away, instead of
// waiting two daily runs of check-resource-links.mjs. Dead = the domain no
// longer resolves (ENOTFOUND) or the page answers 404/410. Hidden, not
// deleted: link_status 'dead' is filtered out by getResources() and the admin
// panel's force-show can bring one back. Report: scripts/reports/dead-imports-2026-12-05.csv
//   node scripts/hide-dead-imports-2026-12-05.mjs [--write]
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const WRITE = process.argv.includes('--write')
const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const rows = []
for (let f = 0; ; f += 1000) {
  const { data, error } = await s.from('resources').select('id, name, url, group_name').eq('link_status', 'unchecked').eq('link_force_show', false).order('id').range(f, f + 999)
  if (error) throw error
  rows.push(...data); if (data.length < 1000) break
}
async function probe(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': UA, accept: 'text/html' } })
      r.body?.cancel()
      return r.status === 404 || r.status === 410 ? `http ${r.status}` : null
    } catch (e) {
      const code = e.cause?.code
      if (code === 'ENOTFOUND' && attempt === 1) return 'domain gone'
      if (code !== 'ENOTFOUND') return null // timeouts, TLS, resets: not proof, leave for the daily checker
    }
  }
}
const dead = []; let next = 0
await Promise.all(Array.from({ length: 16 }, async () => {
  while (next < rows.length) { const r = rows[next++]; const why = await probe(r.url); if (why) dead.push({ ...r, why }) }
}))
fs.writeFileSync('scripts/reports/dead-imports-2026-12-05.csv', 'name,url,category,reason\n' + dead.map((r) => [r.name, r.url, r.group_name, r.why].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'))
if (WRITE) for (const r of dead) {
  const { error } = await s.from('resources').update({ link_status: 'dead', link_checked_at: new Date().toISOString(), link_fail_count: 2 }).eq('id', r.id)
  if (error) throw error
}
console.log(`${rows.length} checked, ${dead.length} dead (${dead.filter((d) => d.why === 'domain gone').length} domain gone)${WRITE ? ', hidden' : ''}`)
