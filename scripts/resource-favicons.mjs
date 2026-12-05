// Fetch a favicon for every resource that has none, store it in Cloudinary
// (docs/resources/favicons/<host>) and save the URL in resources.favicon_url.
// Idempotent: rows that already have a favicon are skipped.
//   node scripts/resource-favicons.mjs [--dry-run]
import { createClient } from '@supabase/supabase-js'
import { v2 as cloudinary } from 'cloudinary'
import fs from 'node:fs'

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const DRY = process.argv.includes('--dry-run')
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
cloudinary.config({ cloud_name: env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET })

// Paged read (PostgREST caps a response at 1,000 rows).
const data = []
for (let from = 0; ; from += 1000) {
  const { data: page, error } = await supabase.from('resources').select('id, name, url').is('favicon_url', null).order('id').range(from, from + 999)
  if (error) throw error
  data.push(...page)
  if (page.length < 1000) break
}
let ok = 0; const failed = []
for (const r of data) {
  try {
    const host = new URL(r.url).hostname.replace(/^www\./, '')
    const res = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`, { signal: AbortSignal.timeout(10000) })
    const buf = Buffer.from(await res.arrayBuffer())
    if (!res.ok || buf.byteLength < 100) throw new Error(`no icon (${res.status})`)
    if (DRY) { ok++; continue }
    const url = await new Promise((resolve, reject) => cloudinary.uploader.upload_stream(
      { public_id: `docs/resources/favicons/${host.replace(/[^a-z0-9.-]/gi, '-')}`, resource_type: 'image', overwrite: true },
      (err, result) => (err || !result ? reject(err) : resolve(result.secure_url))).end(buf))
    const { error: e } = await supabase.from('resources').update({ favicon_url: url }).eq('id', r.id)
    if (e) throw e
    ok++
  } catch (e) { failed.push(`${r.name} (${r.url}): ${e.message ?? e}`) }
}
console.log(`${ok}/${data.length} favicons ${DRY ? 'found' : 'saved'}`)
failed.forEach((f) => console.log('  failed: ' + f))
