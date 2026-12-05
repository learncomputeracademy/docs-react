// Translate a category's lessons English -> Bengali with Sarvam (sarvam-translate:v1)
// and write them to doc_translations (the same rows the admin BN editor edits).
//
//   node scripts/translate-sarvam.mjs basics             # dry run: translate + report, no DB write
//   node scripts/translate-sarvam.mjs basics --write     # also back up current BN rows, write, revalidate live
//
// Structure always comes from the English doc (same block ids, anchors, images, code,
// quiz answers). Only human-readable text is sent to Sarvam. Every HTML string is checked:
// same tags, same hrefs, same <code> contents. A failing string is retried once, then
// translated text-node by text-node (markup untouched). Responses are cached in
// scripts/.cache/sarvam.json so a re-run never pays twice for the same string.
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')] })
)
const category = process.argv[2]
const WRITE = process.argv.includes('--write')
// --partial: no API calls at all. Write only lessons whose every string is already cached
// (fully translated); lessons with anything untranslated keep their current Bengali row.
const PARTIAL = process.argv.includes('--partial')
const incomplete = new Set()
// Per-category word fixes applied to Sarvam's output (free, no API). In CSS/HTML "property"
// is a CSS property, never সম্পত্তি (wealth); elsewhere (e.g. intellectual property) it is right.
const GLOSSARY = { css: [[/সম্পত্তি/g, 'প্রপার্টি']], html: [[/সম্পত্তি/g, 'প্রপার্টি']] }[category] ?? []
const fix = (s) => GLOSSARY.reduce((a, [re, to]) => a.replace(re, to), s)
// Budget guard: every run first prices itself (no API calls) and stops if the uncached
// characters exceed --max=<chars> (default 50000, about Rs 100). Sarvam bills every
// character sent, markup and whitespace included, so a debugging re-run is real money.
const MAX = Number(process.argv.find((a) => a.startsWith('--max='))?.slice(6) ?? 50000)
if (!category) throw new Error('usage: node scripts/translate-sarvam.mjs <category> [--write]')
const LIVE = 'https://docs.learncomputer.in'
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

const CACHE_FILE = 'scripts/.cache/sarvam.json'
fs.mkdirSync('scripts/.cache', { recursive: true }); fs.mkdirSync('scripts/reports', { recursive: true })
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {}
const saveCache = () => fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))
let charsSent = 0
// SARVAM_API_KEY may hold several comma-separated keys (the owner's accounts, with Sarvam's
// permission). They are used in order; a key is dropped when Sarvam reports insufficient_quota.
const KEYS = env.SARVAM_API_KEY.split(',').map((k) => k.trim()).filter(Boolean)
let keyIdx = 0
let ESTIMATE = false
const pending = new Set()
const issues = []

async function sarvam(input) {
  if (!/[A-Za-z]/.test(input)) return input // numbers, emoji, punctuation only
  if (cache[input]) return fix(cache[input])
  // Sarvam's hard limit is 2000 chars per request: split long text at sentence ends (or, failing
  // that, at spaces) and translate the pieces. Each piece is cached on its own.
  if (input.length > 1800) {
    const pieces = []; let cur = ''
    for (const s of input.split(/(?<=[.!?:;])\s+/).flatMap((s) => s.length > 1800 ? s.match(/[\s\S]{1,1800}(?=\s|$)|[\s\S]{1,1800}/g) : [s])) {
      if (cur && (cur + ' ' + s).length > 1800) { pieces.push(cur); cur = '' }
      cur = cur ? cur + ' ' + s : s
    }
    if (cur) pieces.push(cur)
    return (await Promise.all(pieces.map((p) => sarvam(p)))).join(' ')
  }
  if (ESTIMATE) { pending.add(input); return input }
  // Fallback pieces (text-node splits) are invisible to the estimate pass; in --partial a
  // lesson that would need one is skipped rather than calling the API.
  if (PARTIAL) throw Object.assign(new Error('not cached'), { notCached: true })
  for (let attempt = 0; ; attempt++) {
    const k = keyIdx
    if (k >= KEYS.length) throw new Error('all Sarvam keys are out of credits; progress is cached, re-run after adding a key')
    const r = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: { 'api-subscription-key': KEYS[k], 'content-type': 'application/json' },
      body: JSON.stringify({ input, source_language_code: 'en-IN', target_language_code: 'bn-IN', model: 'sarvam-translate:v1', mode: 'formal' }),
    })
    if (r.ok) { charsSent += input.length; const out = (await r.json()).translated_text; cache[input] = out; saveCache(); return fix(out) }
    const body = await r.text()
    // Out of credits on this key: move to the next one (only once, even with parallel calls).
    if (/insufficient_quota/i.test(body)) {
      if (keyIdx === k) { keyIdx++; console.log(`key ${k + 1}/${KEYS.length} out of credits, switching to key ${keyIdx + 1}`) }
      attempt--; continue
    }
    // Sarvam's filter rejects some lesson text (e.g. HTML examples with <script>/<form>) as
    // "potentially unsafe". Keep that string in English and report it; don't abort the run.
    if (r.status === 400 && /unsafe content/i.test(body)) {
      issues.push(`rejected by Sarvam as unsafe, left in English: ${input.slice(0, 100)}`)
      cache[input] = input; saveCache() // decided: stays English, never re-sent
      return input
    }
    if ((r.status === 429 || r.status >= 500) && attempt < 5) { await new Promise((s) => setTimeout(s, 2000 * (attempt + 1))); continue }
    throw new Error(`Sarvam ${r.status}: ${body.slice(0, 300)}`)
  }
}

// Markup fingerprint: tag names in order, hrefs, and <code> contents must survive.
const sig = (h) => JSON.stringify([
  [...h.matchAll(/<\/?([a-z0-9]+)/gi)].map((m) => m[0].toLowerCase()).sort(),
  [...h.matchAll(/href="([^"]*)"/g)].map((m) => m[1]),
  [...h.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)].map((m) => m[1]),
])

// Pieces of at most ~1800 chars, cut only after block-level closing tags.
function chunks(html) {
  if (html.length <= 1800) return [html]
  const parts = html.split(/(?<=<\/(?:p|li|ul|ol|div|table|blockquote)>|<hr\s*\/?>)/i)
  const out = []; let cur = ''
  for (const p of parts) { if (cur && (cur + p).length > 1800) { out.push(cur); cur = '' } cur += p }
  if (cur) out.push(cur)
  return out
}

// Fallback: translate each text node on its own, markup kept byte-for-byte.
async function byTextNode(html) {
  const pieces = html.split(/(<[^>]+>)/)
  let inCode = 0
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]
    if (p.startsWith('<')) { if (/^<code|^<pre/i.test(p)) inCode++; else if (/^<\/code|^<\/pre/i.test(p)) inCode--; continue }
    if (inCode || !/[A-Za-z]{2}/.test(p)) continue
    const lead = p.match(/^\s*/)[0], trail = p.match(/\s*$/)[0]
    pieces[i] = lead + (await sarvam(p.trim())) + trail
  }
  return pieces.join('')
}

// Sarvam drops block wrappers (<p>, <hr>, <li>) freely, so block-level tags never go to it:
// each run of inline content between them is translated on its own and the wrappers are
// put back verbatim. Only inline markup (<b>, <a>, <code>) has to survive the round trip.
const BLOCK = /(<\/?(?:p|li|ul|ol|hr|br|div|h[1-6]|table|thead|tbody|tr|td|th|blockquote|pre)\b[^>]*>)/i
async function inline(c, where) {
  const lead = c.match(/^\s*/)[0], trail = c.match(/\s*$/)[0], core = c.trim()
  // No retry: it rarely fixed markup, and dropping the cache entry to retry re-billed every
  // failing string on every run (2026-12-02: ~35K chars wasted across two runs).
  const t = await sarvam(core)
  if (sig(t) === sig(core)) return lead + t + trail
  // "<b>Label:</b> description" splits cleanly into two pieces — translate piece by piece.
  // Otherwise, if only emphasis (b/strong/i/em) was lost, a whole-sentence translation without
  // the bold reads far better than a sentence stitched from fragments. Links and code must survive.
  const essential = (h) => sig(h.replace(/<\/?(?:b|strong|i|em)\b[^>]*>/gi, ''))
  if (!/^<(b|strong)>[^<]*<\/\1>/i.test(core) && essential(t) === essential(core)) {
    issues.push(`${where}: bold/italic dropped (kept sentence): ${core.slice(0, 80)}`)
    return lead + t + trail
  }
  issues.push(`${where}: text-node fallback: ${core.slice(0, 80)}`)
  return lead + (await byTextNode(core)) + trail
}
async function html(src, where) {
  if (!src) return src
  const parts = src.split(BLOCK)
  let inPre = 0
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    if (BLOCK.test(p) && p.startsWith('<')) { if (/^<pre/i.test(p)) inPre++; else if (/^<\/pre/i.test(p)) inPre--; continue }
    if (inPre || !/[A-Za-z]/.test(p)) continue
    parts[i] = (await Promise.all(chunks(p).map((c) => inline(c, where)))).join('')
  }
  return parts.join('')
}
const text = (s) => (s ? sarvam(s) : s)

async function translateBlock(b, where) {
  const w = `${where}#${b.id}`
  switch (b.type) {
    case 'richtext': return { ...b, html: await html(b.html, w) }
    case 'heading': return { ...b, text: await text(b.text) }
    case 'callout': return { ...b, title: await text(b.title), html: await html(b.html, w) }
    case 'image': return { ...b, alt: await text(b.alt), caption: await text(b.caption) }
    case 'table': return {
      ...b,
      header: b.header && await Promise.all(b.header.map((c) => html(c, w))),
      rows: b.rows && await Promise.all(b.rows.map((r) => Promise.all(r.map((c) => html(c, w))))),
    }
    case 'quiz': return {
      ...b,
      questions: await Promise.all(b.questions.map(async (q) => ({
        ...q,
        prompt: await html(q.prompt, w),
        options: await Promise.all(q.options.map((o) => html(o, w))),
        ...(q.explain ? { explain: await html(q.explain, w) } : {}),
      }))),
    }
    case 'code': return b
    default: issues.push(`${w}: unknown block type ${b.type}, left in English`); return b
  }
}

const { data: cat, error: catErr } = await supabase.from('categories').select('id').eq('slug', category).single()
if (catErr) throw catErr
const { data: docs, error } = await supabase.from('docs').select('id, path, title, meta_title, meta_description, blocks, toc').eq('category_id', cat.id).order('path')
if (error) throw error
const { data: oldRows } = await supabase.from('doc_translations').select('*').eq('locale', 'bn').in('doc_id', docs.map((d) => d.id))

async function translateAll() {
const results = []
for (const d of docs) {
  if (!ESTIMATE && PARTIAL && incomplete.has(d.path)) { console.log(`skipped (not fully translated) ${d.path}`); continue }
  const before = pending.size
  const blocks = []
  try { for (const b of d.blocks) blocks.push(await translateBlock(b, d.path)) }
  catch (e) { if (!e.notCached) throw e; console.log(`skipped (needs uncached fallback) ${d.path}`); continue }
  const headingText = new Map(blocks.filter((b) => b.type === 'heading').map((b) => [b.anchor, b.text]))
  const [mtHead, ...mtTail] = (d.meta_title ?? '').split(' | ')
  results.push({
    doc_id: d.id, path: d.path, locale: 'bn',
    title: await text(d.title),
    meta_title: d.meta_title ? [await text(mtHead), ...mtTail].join(' | ') : null,
    meta_description: await text(d.meta_description),
    blocks,
    toc: (d.toc ?? []).map((t) => ({ ...t, text: headingText.get(t.id) ?? t.text })),
  })
  if (ESTIMATE && pending.size > before) incomplete.add(d.path)
  if (!ESTIMATE) console.log(`translated ${d.path}`)
}
return results
}

ESTIMATE = true
await translateAll()
issues.length = 0
const estimate = [...pending].reduce((a, s) => a + s.length, 0)
console.log(`estimate: ${estimate} uncached chars (~Rs ${(estimate / 500).toFixed(0)}), budget ${MAX}`)
if (PARTIAL) console.log(`partial: ${docs.length - incomplete.size} complete lessons will be written, ${incomplete.size} skipped`)
else if (estimate > MAX) { console.log('over budget: re-run with --max=<chars> to approve'); process.exit(1) }
ESTIMATE = false
const results = await translateAll()

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
fs.writeFileSync(`scripts/reports/sarvam-${category}-${stamp}.json`, JSON.stringify({ charsSent, issues, results }, null, 2))
console.log(`\n${results.length} lessons, ${charsSent} new chars sent (~Rs ${(charsSent / 500).toFixed(0)}), ${issues.length} issues`)
issues.forEach((i) => console.log('  ' + i))

if (WRITE) {
  fs.writeFileSync(`scripts/reports/sarvam-${category}-ROLLBACK-${stamp}.json`, JSON.stringify(oldRows, null, 2))
  console.log(`rollback copy: scripts/reports/sarvam-${category}-ROLLBACK-${stamp}.json`)
  for (const r of results) {
    const { path, ...row } = r
    const existing = oldRows.find((o) => o.doc_id === r.doc_id)
    const q = existing
      ? supabase.from('doc_translations').update(row).eq('id', existing.id)
      : supabase.from('doc_translations').insert(row)
    const { error: e } = await q
    if (e) throw new Error(`${path}: ${e.message}`)
    // Service-role writes skip the DB revalidate trigger (migration 011) — call it ourselves,
    // shaped like the webhook so the route picks doc + sidebar + search tags and /bn/<path>.
    const rv = await fetch(`${LIVE}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': env.REVALIDATE_SECRET },
      body: JSON.stringify({ table: 'doc_translations', record: { doc_id: r.doc_id } }),
    })
    console.log(`wrote + revalidated ${path} (${rv.status})`)
  }
}
