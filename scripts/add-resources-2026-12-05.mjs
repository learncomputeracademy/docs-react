// Adds the owner's 2026-12-05 list of design/dev sites to /resources.
// Skips URLs already listed. Fetches each favicon (Google s2 -> Cloudinary)
// and checks whether the site allows our preview iframe, same rules as
// scripts/check-embeddable.mjs. Re-runnable: existing URLs are skipped.
//   node scripts/add-resources-2026-12-05.mjs [--write]
import { createClient } from '@supabase/supabase-js'
import { v2 as cloudinary } from 'cloudinary'
import fs from 'node:fs'

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const WRITE = process.argv.includes('--write')
const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
cloudinary.config({ cloud_name: env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET })
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

// [category slug, name, url, description]
const LIST = [
  ['design-systems', 'Aceternity UI', 'https://ui.aceternity.com/', 'Animated React and Tailwind components and landing page blocks to copy and paste.'],
  ['design-systems', 'unlumen UI', 'https://ui.unlumen.com/', 'React components with Tailwind and Motion, installed through the shadcn CLI.'],
  ['design-systems', 'Magic UI', 'https://magicui.design/', 'Animated components and templates for landing pages, built for shadcn/ui.'],
  ['design-systems', 'SmoothUI', 'https://smoothui.dev/', 'Animated React components that drop into a shadcn/ui project.'],
  ['design-systems', 'NeoBrutalism (RetroUI)', 'https://neobrutalism.com/', 'Bold, retro neo-brutalist UI components for React and Next.js.'],
  ['design-systems', '21st.dev', 'https://21st.dev/', 'Thousands of community React and Tailwind components with live previews.'],
  ['design-systems', 'Kexsio Animations', 'https://kexsio.com/animations', 'Live previews of animated components, with code and the prompt that made them.'],
  ['design-systems', 'Skiper UI', 'https://skiper-ui.com/', 'Unusual, eye-catching components for shadcn/ui and Next.js.'],
  ['design-systems', 'React Bits', 'https://reactbits.dev/', 'Free open-source animated text, backgrounds and cards for React.'],
  ['design-systems', 'Vengeance UI', 'https://www.vengenceui.com/', 'Animated React components and interactions for landing pages.'],
  ['design-systems', 'Hyperiux Vault', 'https://vault.hyperiux.com/', 'Interaction effects for React and Next.js, many of them free.'],
  ['design-systems', 'Cult UI', 'https://www.cult-ui.com/', 'Open-source shadcn components, animated blocks and full templates.'],
  ['design-systems', 'Eldora UI', 'https://www.eldoraui.site/', 'Animated components and templates for landing pages.'],
  ['design-systems', 'Svelte Animations', 'https://animation-svelte.vercel.app/', 'Animated UI components for Svelte projects.'],
  ['design-systems', 'Lunar UI', 'https://lunarui.dev/', 'Plug-and-play Tailwind CSS sections for landing pages.'],
  ['design-systems', 'Toggle Supply', 'https://www.toggle.supply/', 'Hand-coded UI components, animations and interactions.'],
  ['design-systems', 'Shadcnblocks', 'https://www.shadcnblocks.com/', 'Ready-made page blocks and components built on shadcn/ui.'],
  ['design-systems', 'Animate UI', 'https://animate-ui.com/', 'Animated versions of Radix, Base UI and React Aria primitives.'],
  ['design-systems', 'UI Layouts', 'https://www.ui-layouts.com/', 'Open-source React and Tailwind components and website sections.'],
  ['design-systems', 'Hover.dev', 'https://www.hover.dev/', 'Animated React and Tailwind components and templates.'],
  ['design-systems', 'Animata', 'https://animata.design/', 'Free copy-paste animated React components built with Tailwind.'],
  ['design-systems', 'Componentry', 'https://componentry.dev/', 'Animated React components with styling and motion done for you.'],
  ['design-systems', 'FeralUI', 'https://feralui.dev/', 'Playful, physics-driven React elements, like a pull-cord and claw machine.'],
  ['design-systems', 'BagUI', 'https://www.bagui.pro/', 'Open-source shadcn/ui components, blocks and templates.'],
  ['design-systems', 'Opensource UI', 'https://opensourceui.in/', 'Free MIT-licensed React components, blocks and device mockups.'],
  ['design-systems', 'Shadcn Studio', 'https://shadcnstudio.com/components', 'Hundreds of free variants of every shadcn/ui component.'],
  ['design-systems', 'transition-kit', 'https://transition-kit.space/', 'View Transition components for React and shadcn.'],
  ['design-systems', 'tweakcn', 'https://tweakcn.com/', 'Visual theme editor for shadcn/ui: pick colours, fonts and radius, copy the CSS.'],
  ['design-systems', 'Toolcraft', 'https://toolcraft.sh/', 'Open-source starter kit and UI library for building your own design apps.'],
  ['animation', 'Animmaster Lib', 'https://animmasterlib.dev/', 'Animated components: scroll effects, WebGL shaders, sliders and menus.'],
  ['animation', 'animos', 'https://animos.app/', 'Motion templates for showing off designs, exported as MP4 or WebM in the browser.'],
  ['inspiration', 'Unsection', 'https://www.unsection.com/', 'Website inspiration organised by section: heroes, pricing, footers and more.'],
  ['inspiration', 'CallToInspiration', 'https://calltoinspiration.com/', 'Real UI examples sorted by pattern: logins, popups, pricing, dashboards.'],
  ['inspiration', 'Supahero', 'https://supahero.io/', 'A library of website hero sections.'],
  ['inspiration', 'Refero Styles', 'https://styles.refero.design/', 'Real website styles with their colours, typography and spacing broken down.'],
  ['inspiration', 'ScreensDesign', 'https://screensdesign.com/', 'Real iOS app screens, onboarding flows and paywalls to study.'],
  ['inspiration', 'Landing Love', 'https://www.landing.love/', 'Curated landing page designs.'],
  ['inspiration', 'Dark Design', 'https://www.dark.design/', 'Hand-picked dark-themed websites.'],
  ['inspiration', 'Recent Design', 'https://recent.design/', 'A daily feed of design inspiration.'],
  ['design-resources', 'The Base', 'https://thebase.design/', 'Free mockups, fonts, illustrations, icons and Framer templates.'],
  ['design-resources', 'Toolfolio', 'https://toolfolio.com/', 'Directory of tools for design, productivity, AI and social media.'],
  ['design-resources', 'HorizonX', 'https://horizonx.so/', 'Shader backgrounds, textures, mockups and Figma UI kits.'],
  ['gradients', 'Colir', 'https://colir.space/', 'Gradient maker with curve-based colour control and blend modes.'],
  ['gradients', 'FluidShader', 'https://fluidshader.vercel.app/', 'Free editor for animated WebGL fluid gradients.'],
  ['gradients', 'Aura Gradients', 'https://auragradients.vercel.app/', 'Mesh and ambient gradient maker that exports CSS, Tailwind or SVG.'],
  ['gradients', 'Paper Shaders', 'https://shaders.paper.design/', 'Lightweight shader effects to use as React components or GLSL.'],
  ['generators', 'Durves', 'https://www.durves.com/', 'Create and export dot patterns for graphics and UI.'],
  ['generators', 'MagicPattern', 'https://www.magicpattern.design/', '30+ tools for patterns, gradients, blobs and backgrounds.'],
  ['generators', 'Particle Simulator', 'https://particles.casberry.in/', 'Design and animate 3D particle effects in the browser and export the code.'],
  ['css-generators', 'shadowLab', 'https://shadowlab.mocarski.design/', 'Playground for building box shadows for the web and React Native.'],
  ['mockups', 'mckp.live', 'https://mckp.live/', 'Interactive device mockups you can embed or render as video.'],
  ['mockups', 'Presenta', 'https://presenta.design/', 'Free mockup generator: frame a screenshot in a device with 3D angles and backgrounds.'],
  ['design-ui', 'Unicorn Studio', 'https://www.unicorn.studio/', 'Visual tool for interactive web graphics, effects and motion.'],
  ['design-ui', 'Shaders', 'https://shaders.com/', 'Desktop app for designing interactive web shaders.'],
  ['website-builders', 'PeachWeb', 'https://peachweb.io/', 'No-code builder for interactive 3D websites.'],
  ['website-builders', 'Aura', 'https://www.aura.build/', 'AI landing page builder that exports to HTML and Figma.'],
  ['javascript-libraries', 'Three.js', 'https://threejs.org/', 'The standard JavaScript library for 3D graphics in the browser.'],
  ['javascript-libraries', 'Threlte', 'https://threlte.xyz/', '3D framework for Svelte, built on Three.js.'],
  ['javascript-libraries', 'Theatre.js', 'https://www.theatrejs.com/', 'Animation library with a visual timeline editor for the web.'],
  ['ai-tools', 'Manus', 'https://manus.im/', 'AI agent that carries out multi-step tasks for you.'],
  ['ai-tools', 'Luma AI', 'https://lumalabs.ai/', 'AI video and image generation.'],
  ['ai-tools', 'Kombai', 'https://kombai.com/', 'AI that turns designs into production frontend code.'],
  ['ai-tools', 'Dify', 'https://github.com/langgenius/dify', 'Open-source platform for building AI apps, agents and RAG pipelines.'],
  ['ai-tools', 'Langflow', 'https://www.langflow.org/', 'Low-code visual builder for AI agents and RAG apps.'],
  ['ai-tools', 'MotionSites', 'https://motionsites.ai/', 'Website and 3D templates written as prompts for AI coding tools.'],
  ['ai-tools', 'GetLayers', 'https://www.getlayers.ai/', 'Web templates, 3D scenes and backgrounds, each copyable as one AI prompt.'],
  ['ai-tools', 'vividsites', 'https://www.vividsites.app/', 'Prompts for cinematic 3D and scroll websites, for Claude Code and Cursor.'],
  ['ai-tools', 'VibeUI', 'https://vibeui.online/', 'Free layout prompts for AI UI generation: auth, pricing, hero, bento.'],
  ['social-media', 'Pixlo', 'https://pixlo.me/', 'Turn photos into video slideshows for Reels and Stories.'],
  ['social-media', 'ContentCore', 'https://contentcore.xyz/', 'Make social content quickly and save it as images or videos.'],
  ['productivity', 'Stirling PDF', 'https://www.stirling.com/', 'Free, private PDF editor you can also host yourself.'],
  ['hosting-deployment', 'Coolify', 'https://coolify.io/', 'Open-source, self-hosted alternative to Heroku and Vercel.'],
]

const norm = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase().split(/[?#]/)[0]
const { data: cats } = await s.from('resource_categories').select('id, slug, name')
const cat = Object.fromEntries(cats.map((c) => [c.slug, c]))
const rows = []
for (let f = 0; ; f += 1000) { const { data, error } = await s.from('resources').select('url, category_id, sort_order').range(f, f + 999); if (error) throw error; rows.push(...data); if (data.length < 1000) break }
const known = new Set(rows.map((r) => norm(r.url)))
const maxOrder = {}
for (const r of rows) maxOrder[r.category_id] = Math.max(maxOrder[r.category_id] ?? 0, r.sort_order ?? 0)

async function favicon(url) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  const res = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`, { signal: AbortSignal.timeout(10000) })
  const buf = Buffer.from(await res.arrayBuffer())
  if (!res.ok || buf.byteLength < 100) return null
  return new Promise((resolve, reject) => cloudinary.uploader.upload_stream(
    { public_id: `docs/resources/favicons/${host.replace(/[^a-z0-9.-]/gi, '-')}`, resource_type: 'image', overwrite: true },
    (err, result) => (err || !result ? reject(err) : resolve(result.secure_url))).end(buf))
}
async function embeddable(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': UA, accept: 'text/html' } })
    r.body?.cancel()
    const xfo = (r.headers.get('x-frame-options') || '').toLowerCase()
    let v = !(xfo.includes('deny') || xfo.includes('sameorigin'))
    const fa = (r.headers.get('content-security-policy') || '').toLowerCase().split(';').map((d) => d.trim()).find((d) => d.startsWith('frame-ancestors'))
    if (v && fa && !fa.split(/\s+/).slice(1).some((x) => x === '*' || x === 'https:' || x.includes('docs.learncomputer.in'))) v = false
    if (r.status >= 400) return v === false ? false : null
    return v
  } catch { return null }
}

let added = 0
for (const [slug, name, url, description] of LIST) {
  const c = cat[slug]
  if (!c) throw new Error(`no category ${slug}`)
  if (known.has(norm(url))) { console.log(`skip (listed) ${name}`); continue }
  if (!WRITE) { console.log(`would add ${name} -> ${c.name}`); continue }
  const [icon, emb] = await Promise.all([favicon(url).catch(() => null), embeddable(url)])
  maxOrder[c.id] = (maxOrder[c.id] ?? 0) + 1
  const { error } = await s.from('resources').insert({
    category_id: c.id, group_name: c.name, name, url, description, favicon_url: icon, embeddable: emb, sort_order: maxOrder[c.id],
  })
  if (error) { console.log(`FAILED ${name}: ${error.message}`); continue }
  known.add(norm(url)); added++
  console.log(`added ${name} -> ${c.name}  icon:${icon ? 'y' : 'n'} preview:${emb}`)
}
console.log(`${added} added`)
