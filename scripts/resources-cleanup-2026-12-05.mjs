// One-off cleanup approved by the user on 2026-12-05. The backup taken before
// it ran is scripts/reports/resources-backup-2026-12-05.json.
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split('\n').filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(),l.slice(i+1).trim()]}))
const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const log = []
const { data: cats } = await s.from('resource_categories').select('id, slug, name')
const cat = Object.fromEntries(cats.map((c) => [c.slug, c]))
const one = async (name) => { const { data } = await s.from('resources').select('id, name, url').eq('name', name); if (data.length !== 1) throw new Error(`${name}: ${data.length} rows`); return data[0] }
const move = (slug) => ({ category_id: cat[slug].id, group_name: cat[slug].name })

// 1. Dated sites + Lorem Ipsum: delete.
for (const name of ['The AppGuruz', 'Gradient Background', 'Text Input Effects', 'Code My UI', 'Font Zone', 'Canva', 'Lorem Ipsum']) {
  const r = await one(name); const { error } = await s.from('resources').delete().eq('id', r.id); if (error) throw error; log.push(`deleted ${name} (${r.url})`)
}
// 2. Duplicates and mirrors.
{ const r = await one('Font Awesome 4.7.0'); await s.from('resources').delete().eq('id', r.id); log.push('deleted Font Awesome 4.7.0 (duplicate)') }
{ const r = await one('Font Awesome 5.15.1'); await s.from('resources').update({ name: 'Font Awesome', url: 'https://fontawesome.com/icons', ...move('free-icons') }).eq('id', r.id); log.push('Font Awesome 5.15.1 -> "Font Awesome", current site, moved to Free Icons') }
{ const r = await one('Boxicons'); await s.from('resources').update(move('free-icons')).eq('id', r.id); log.push('Boxicons moved Free Fonts -> Free Icons') }
{ const r = await one('Material Icons'); await s.from('resources').update({ name: 'Material Symbols', url: 'https://fonts.google.com/icons', favicon_url: null, link_status: 'unchecked' }).eq('id', r.id); log.push('Material Icons mirror -> official Google Material Symbols') }
for (const n of ['W3Schools JavaScript', 'W3Schools jQuery']) { const r = await one(n); await s.from('resources').update(move('w3schools')).eq('id', r.id); log.push(`${n} moved JavaScript Libraries -> W3Schools`) }
{ const r = await one('Cloudflare Pages'); await s.from('resources').update({ url: 'https://www.cloudflare.com/products/pages/', link_status: 'unchecked' }).eq('id', r.id); log.push('Cloudflare Pages URL updated to where it now redirects') }
// 3. Live sites that block the checker: show anyway.
const { data: flagged } = await s.from('resources').update({ link_force_show: true }).eq('link_status', 'dead').select('name')
log.push(`force-shown (bot-blocked but live): ${flagged.map((r) => r.name).join(', ')}`)
// 4. Lorem Ipsum category is now empty.
const { count } = await s.from('resources').select('id', { count: 'exact', head: true }).eq('category_id', cat['lorem-ipsum'].id)
if (!count) { await s.from('resource_categories').delete().eq('id', cat['lorem-ipsum'].id); log.push('deleted empty category Lorem Ipsum') }
console.log(log.join('\n'))
