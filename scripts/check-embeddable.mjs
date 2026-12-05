// Decide, per resource, whether its site may be shown inside our /resources
// preview pane (an <iframe>). A site refuses when it sends
//   X-Frame-Options: DENY / SAMEORIGIN, or
//   Content-Security-Policy: frame-ancestors ... without '*'
// Result goes to resources.embeddable (migration 016): true / false, or null
// when the site could not be reached (the page then tries the iframe anyway).
//
//   node scripts/check-embeddable.mjs            # only rows not checked yet
//   node scripts/check-embeddable.mjs --all      # re-check everything
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const ALL = process.argv.includes('--all')
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const OUR_HOST = 'docs.learncomputer.in'

export function verdict(headers) {
  const xfo = (headers.get('x-frame-options') || '').toLowerCase()
  if (xfo.includes('deny') || xfo.includes('sameorigin')) return false
  const csp = (headers.get('content-security-policy') || '').toLowerCase()
  const fa = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('frame-ancestors'))
  if (fa) {
    const sources = fa.split(/\s+/).slice(1)
    if (!sources.some((s) => s === '*' || s === 'https:' || s.includes(OUR_HOST))) return false
  }
  return true
}

async function check(url) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': UA, accept: 'text/html' } })
    r.body?.cancel()
    const v = verdict(r.headers)
    // A bot-protection page (403/429) often still carries the site's refusal
    // header (coolors.co: 403 + X-Frame-Options SAMEORIGIN) — that "no" is
    // trustworthy; a "yes" from an error page is not.
    if (r.status >= 400) return v === false ? false : null
    return v
  } catch {
    return null
  }
}

const rows = []
for (let from = 0; ; from += 1000) {
  let q = supabase.from('resources').select('id, url').order('id').range(from, from + 999)
  if (!ALL) q = q.is('embeddable', null)
  const { data, error } = await q
  if (error) throw error
  rows.push(...data)
  if (data.length < 1000) break
}

let yes = 0, no = 0, unknown = 0, next = 0
async function lane() {
  while (next < rows.length) {
    const r = rows[next++]
    const v = await check(r.url)
    if (v === null) { unknown++; continue }
    v ? yes++ : no++
    const { error } = await supabase.from('resources').update({ embeddable: v }).eq('id', r.id)
    if (error) throw error
    if ((yes + no) % 250 === 0) console.log(`  ${yes + no + unknown}/${rows.length}`)
  }
}
await Promise.all(Array.from({ length: 12 }, lane))
console.log(`${rows.length} checked: ${yes} allow preview, ${no} refuse, ${unknown} unreachable (left unknown)`)
