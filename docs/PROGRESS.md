# Progress journal

**Read this first when starting a new session.** It is the running record of what is done,
what is next, and what was learned the hard way.

**How to use it:** append a dated entry per working session. Newest at the top. State what
actually happened, including what failed — a journal that only records successes is useless
for picking up work weeks later.

---

## 2026-12-22 — Click-to-zoom on lesson images

- Every lesson image at least 200 px wide opens a full-screen viewer on click (EN and BN): pinch, scroll, double-click/tap or the +/- buttons to zoom (up to 600%), drag to move, `0` or the reset button to reset. Esc, the X or a click outside the picture closes it.
- `components/blocks/image-viewer.tsx`, opened by `components/blocks/lesson-image.tsx`. Uses `react-zoom-pan-pinch` 4.4.0 (new dependency), downloaded only on the first click, inside a native `<dialog>`.
- Gotcha: the library sets `pointer-events: none` on images, so a click on the picture looked like a click outside it and closed the viewer. The viewer's `<img>` turns it back on inline.
- Checked in desktop Chrome and a 390 px frame; pinch was tested with simulated touch events, not on a real phone.

## 2026-12-05 (later) — resources follow-ups and the "My learning" area

- Resources: added 72 of the owner's 89 sites (`scripts/add-resources-2026-12-05.mjs`), hid 437 dead imported links (`scripts/hide-dead-imports-2026-12-05.mjs`, report `scripts/reports/dead-imports-2026-12-05.csv`; hidden, not deleted), fixed a page-wide horizontal scroll bar caused by long descriptions. Pushed (0efd10d..aa6a019), live revalidated, 2,845 tools live.
- "My learning" (local, committed, not pushed): one tab bar (`components/learning-nav.tsx`) on Overview `/progress`, Subjects `/progress/subjects` (lessons ticked off + best quiz score), Badges `/progress/badges`, Saved tools (`/resources#saved`) and Account `/account`. Account dropped its duplicated numbers and got a Saved tools card. `proxy.ts` lets only `/progress/subjects` and `/progress/badges` through (`/progress/nope` still 404). Checked in the browser, EN and BN.
- Then (pushed): the header avatar opens a My learning menu, and typing stats moved to their own tab `/progress/typing` (Overview keeps a small card: best WPM, tests, average accuracy; the typing test result screen links to it).
- Earlier note, now done: an avatar dropdown menu in the header (the tab bar covers the link between the pages). Idea parked, not approved: "Open in Playground" buttons to code.learncomputer.in (see memory note).

## 2026-12-05 — Resources directory rebuild (local only, not committed or pushed)

- **Migration 015** was run by the user in the Supabase SQL editor and checked: 12
  `resource_categories` rows, all 124 resources linked to a category, and an empty
  `resource_favorites` table. The live site is unaffected because the old columns are kept.
- **Public pages:** `/resources` and `/resources/<category>`, plus sitemap entries.
  - Built on the existing collapsible sidebar from `components/magic/sidebar`, the same one the
    lessons use: icon mode, a drawer on phones, and Ctrl+B.
  - Full-width card grid, `/` to search, quick views (Saved, Featured, New this month) and a
    "New" label for tools added in the last 30 days.
  - **Favourites belong to the learner account** (`resource_favorites`, owner-only RLS). A
    signed-out visitor who clicks the heart gets the sign-in dialog.
  - `proxy.ts` now exempts `resources` from the lesson-path check. Without that, every
    `/resources/x` URL was rewritten to a 404.
- **Admin `/admin/resources`** has two tabs.
  - Resources tab:
    - search, filter by category and status (including "No description"), and sort by
      favourites or newest;
    - edit description (EN + BN), featured flag, favicon refetch and favourite count;
    - bulk add of up to 50 URLs, which fetches each page title and favicon.
  - Categories tab: name in EN and BN, slug, icon picker and up/down ordering. A category can
    only be deleted once it is empty.
  - Bulk add and favicon fetching call `assertEditor()` (the `can_edit` RPC) before making any
    outbound request.
  - **Not tested in the browser**, because Claude can't sign in to the admin panel. `tsc` and
    eslint are clean.
- **Data changes (live DB, invisible to the current live code):**
  - The existing 124 rows had `created_at` backdated to 2026-08-01, so they don't all show "New".
  - Favicons: 111 of 124 saved to Cloudinary under `docs/resources/favicons/`, using
    `scripts/resource-favicons.mjs`. The other 13 are old GitHub-hosted libraries with no
    favicon, and they fall back to `thumbnail_url`.
  - Category icons were set.
- **Ctrl+K search now includes resources.**
  - `resourcesSearchAction` in `lib/actions.ts` is loaded on first open, like the doc index.
  - Results show an external-link icon and open in a new tab.
  - When scores tie, the order is lessons, then tools, then resources.
  - Tested in the browser: "color" shows lessons first, then Color Space and Color Mind.
- **Backup** of every resource row: `scripts/reports/resources-backup-2026-12-05.json`.
- **Cleanup approved by the user and applied** with `scripts/resources-cleanup-2026-12-05.mjs`,
  then revalidated on localhost and on the live site.
  - Kept the jQuery-era plugins, because students still use them.
  - Deleted the dated sites: The AppGuruz, a hashnode "Gradient Background" post, Text Input
    Effects, Code My UI, Font Zone and the Canva article.
  - Deleted Lorem Ipsum and its now-empty category, since the site has its own lorem tool.
  - Duplicates and mirrors: Font Awesome 4.7 deleted, and 5.15.1 renamed "Font Awesome" with the
    current URL. Font Awesome and Boxicons moved to Free Icons. The Material Icons mirror now
    points to the official Google Material Symbols. W3Schools JS and jQuery moved to the
    W3Schools category. Cloudflare Pages URL updated.
  - 18 live sites that block bots (Unsplash, Pexels, Behance, Midjourney and others) set to
    `link_force_show`. A browser-UA curl confirmed they return 403, 429 or 401 and are not dead.
- **thestocks.im import.** The user reported email permission from the site owner, in exchange
  for letting them scrape this site later. Keep that email.
  - Source: their public `https://thestocks.im/data/library.json` (5,461 tools in 35 categories).
  - `python -I scripts/import_thestocks.py [--write] [--include-other]` maps their categories onto
    ours (CATEGORY_MAP), creates the missing ones, strips ref/utm parameters, resolves short
    links and skips duplicates. Report: `scripts/reports/thestocks-import.csv`.
  - Inserted **3,094 tools**, keeping their names, descriptions and dates. Their "Other" feed
    (2,250 Product Hunt launches) was held back and can be added with `--include-other`.
  - Categories went from 11 to 34. Five existing ones were renamed: Stock Photos & Images,
    Icons, Fonts, Font Tools, Colors.
  - **Bug fixed:** PostgREST returns at most 1,000 rows. `getResources`, the admin list, bulk add
    and `check-resource-links.mjs` now read in pages.
  - Pages now carry only what they show (`lib/resources-directory.ts`): the overview has 8 per
    category, a category page shows 120 with a "Show more" button, and search and Saved load the
    full list on demand (`resourceIndexAction`). Compressed size is about 66–70 KB per page,
    which is fine.
  - Favicons for the new rows are being fetched by `scripts/resource-favicons.mjs` (1,000 per
    run, so it is re-run until 0 remain).
  - **Redesigned to match thestocks.im**, three panes:
    - left: the collapsible category sidebar;
    - middle: the tool list (Featured, Recently added, 8 per category on the overview, 150 at a
      time in a category, and search);
    - right: a live `<iframe>` preview of the selected site under a browser-style bar with the
      address, Save (account favourite), Open in new tab, and Share (`navigator.share`, or copy
      a `?tool=<id>` link).
    - Below `lg` there is no preview: rows show the description and open the site in a new tab.
      The site footer is hidden on `/resources*` so the panes fill the screen without page
      scroll.
    - **Many sites refuse iframes** (X-Frame-Options / CSP frame-ancestors). Migration
      **016** adds `resources.embeddable`, filled by `scripts/check-embeddable.mjs`. Rows with
      `false` show an info card with an "Open website" button instead of a broken frame.
      016 was run by the user.
    - Our own check found 1,544 sites that allow a preview, 993 that refuse (a refusal header on
      a 403 page counts, as with coolors.co) and 673 it couldn't reach.
      `scripts/seed-embeddable-from-thestocks.mjs` then marked 358 of the unreachable ones as
      allowing a preview, using thestocks.im's `iframeEnabled` flag. The other 315 stay null.
    - Final split: 1,902 can be previewed. The other 1,308 (refused or undecided) show an info
      card with an "Open website" button, and the undecided ones also get a "Try preview anyway"
      link. Tested in the browser: Coolors shows the card, Color Space shows the live preview.
  - **Category order now follows the preview success rate** (user's request): the category whose
    tools open in the preview most often comes first. Script:
    `node scripts/order-categories-by-preview.mjs [--write]`. It is a snapshot, so re-run it
    after re-running the embeddable check or adding many tools. Current top: CSS Generators
    91%, Gradients 91%, JavaScript Libraries 88%. Bottom: Hosting 25%, AI Tools 13%,
    W3Schools 0%.
  - Inside each category, tools that open in the preview come first, then undecided ones, then
    ones that refuse. This is sorted at render time in `buildDirectoryPage`, not stored, so it
    follows each re-check automatically. Colors now starts with Adobe Color and Color Space,
    and Coolors is near the end.
  - Rows in the list have a hover heart (always shown when saved or on touch screens) and a
    name + description tooltip.
  - **The live site is not revalidated with the 3,000 rows.** The old live page would list them
    all on one page, so the push and the revalidate must happen together. The
  reports folder is git-ignored.
- **Link checker caveat:** 21 rows are marked "dead", but most of them are big live sites
  (Unsplash, Pexels, Behance, Awwwards, Midjourney, Flaticon) that block bots. They are false
  positives and are currently hidden on the live site.
- **Next:**
  - User approval of the removal list.
  - Researching new tools and writing every description (none exist yet).
  - Bengali `/bn/resources`.
  - Commit, then push once the user approves.

---

## 2026-12-02 — Basics Bengali re-translated with Sarvam (live DB, not committed)

- **Why:** a review of 3 random lessons found the Claude Bengali accurate but stiff: too many
  একটি, English sentence order, a few real meaning errors (প্রশ্নবিদ্ধ for "in question",
  জরিমানা for "penalize"). The user wanted to try Sarvam's API (`SARVAM_API_KEY` in `.env.local`).
- **Model choice:** tested on one sample paragraph. `mayura:v1` formal wrote CPU/RAM in Bengali
  script, even inside `<code>`. Its colloquial and code-mixed modes were heavy Banglish ("read
  করে"). `sarvam-translate:v1` (formal only, 2000-character limit) read best and was chosen.
- **Script:** `scripts/translate-sarvam.mjs <category> [--write]`.
  - Builds each lesson from the English blocks (same ids, anchors, images, code, quiz answers).
  - Sarvam strips `<p>`/`<hr>`/`<li>`, so block tags are never sent to it.
  - Inline markup is checked. If bold is lost mid-sentence, the sentence is kept and the bold
    dropped. A lost `<b>Label:</b>` or a lost link or code is translated text node by text node.
  - Translations are cached in `scripts/.cache/sarvam.json`, so a re-run is free.
  - `--write` saves a rollback JSON, updates `doc_translations`, and POSTs the live
    `/api/revalidate`.
- **Done:** all 21 `basics/*` BN rows replaced and revalidated. Checked on the live site with
  curl (the new headings are present).
- **Sarvam usage was about 281K characters (about ₹563) for about 100K characters of text.**
  The four runs sent 163K, 83K, 17.6K and 17.6K. The waste came from three things:
  - Markup was sent along with the text, and blocks with broken markup were sent twice.
  - The block-splitting fix changed the cache keys, so run 2 paid again for most text.
  - A retry deleted the cache entry first, so every failing string was billed again on every
    run.

  The retry has been removed. A clean run on a new category should cost about 1.1× its plain
  text.
- **Rollback:** `scripts/reports/sarvam-basics-ROLLBACK-2026-12-02T06-22-10-360Z.json`. Reports
  are git-ignored, so the only other copies are this file and the daily `backup/docs.json`.
- **Quality caveats, not fixed:**
  - Sarvam is formal and still somewhat literal.
  - It sometimes transliterates terms (AI as এআই) and translates terminal error strings.
  - It dropped the teaching labels "(ইনপুট)/(প্রসেস)/(আউটপুট)" in what-is-a-computer.
  - 16 sentences lost bold. 4 sentences around links or code read choppy.
  - Not clearly better than the old Claude text. Needs a native review before doing other
    categories.
- **Warning:** re-running `--write` overwrites any admin-panel edits made to these rows since.
- **Office (same day):** all 37 `office/*` BN rows replaced and revalidated.
  - Cost: estimated 64,891 characters; 67,469 were actually sent (about ₹135), on the first run
    with no waste.
  - 8 sentences lost bold, and 18 were translated text node by text node.
  - Live check with curl on 3 pages passed.
  - Rollback: `scripts/reports/sarvam-office-ROLLBACK-2026-12-02T06-59-27-898Z.json`.
- **Programming (same day):** all 20 `programming/*` BN rows replaced and revalidated.
  - Cost: 32,071 characters sent (about ₹64), against an estimate of 30,191.
  - 36 text-node fallbacks, because the lessons have a lot of inline `<code>`.
  - Live check with curl on 3 pages passed.
  - Rollback: `scripts/reports/sarvam-programming-ROLLBACK-2026-12-02T07-17-42-385Z.json`.
  - Sarvam spend today was about ₹762, leaving roughly ₹240 of free credits.
- **HTML + CSS (same day), partially done.**
  - Multiple keys: `SARVAM_API_KEY=k1,k2,...`. The user says Sarvam allows using several
    accounts. All 3 keys ran out.
  - Runs stopped for two reasons, both fixed:
    - Sarvam rejects some text with 400 "potentially unsafe content". That text now stays
      English and is cached as English.
    - Inline text over 2000 characters. Text is now split at sentence ends before sending.
  - New `--partial` option makes no API calls. It writes only lessons whose every string is
    cached, and the rest keep their old Claude Bengali.
  - Written: 26 of 44 `html/*` and 35 of 50 `css/*` lessons, checked live.
  - Still untranslated: about 21K characters of HTML and about 40K of CSS. Finish later with new
    keys: `node scripts/translate-sarvam.mjs html --max=25000 --write`, then the same for css
    with `--max=45000`.
  - Rollbacks (these hold the original Claude Bengali for every lesson, the skipped ones
    included):
    - `scripts/reports/sarvam-html-ROLLBACK-2026-12-02T08-19-46-110Z.json`
    - `scripts/reports/sarvam-css-ROLLBACK-2026-12-02T08-20-21-572Z.json`

    Later `--write` runs make new rollback files that hold Sarvam text, so keep these two.
  - Quality:
    - Sarvam translated CSS "property" as সম্পত্তি (wealth). A per-category GLOSSARY in the
      script now rewrites it to প্রপার্টি, for html and css only.
    - About 330 sentences with inline `<code>` were translated text node by text node. They keep
      English word order ("ব্যবহার করুন <code>padding</code> এবং ..."), so they are readable but
      awkward.
    - `tryit` and `loop` blocks are copied from English unchanged (code and images).

---

## 2026-11-27 — dead-code cleanup (local only, not committed or pushed)

- **Impeccable direction contract** removed from `app/layout.tsx`. It was a ~1 KB HTML comment
  rendered into `<body>` on every page (via `dangerouslySetInnerHTML` in an empty `<div>`), only
  needed for the 2026-09-05 finish review. The text now lives in `DESIGN.md` → "Direction Contract".
- **Deleted, zero references anywhere (scripts included):** `components/magic/dot-grid-background.tsx`
  and its `.backup.tsx` copy (the rejected 5th hero-background attempt), `getCategories()` and
  `getCategoryDocs()` in `lib/content.ts`, `DEFAULT_LENGTH_CONTEXT` in `lib/units.ts`,
  `BASE_PREFIX` in `lib/number-system.ts`. `tsc --noEmit` and eslint clean.
- **Checked and kept:** method was `npx knip@5` + a grep for references. `scripts/*.mjs` are
  one-off CLI scripts (knip flags them, but they are the content record). `gray-matter`, `nanoid`, `sharp` are
  used by scripts; `@iconify/json` + `@svgr/*` by `unplugin-icons`. `public/BingSiteAuth.xml`
  and the IndexNow key `.txt` are verification files. ~58 "unused exports" are values used
  inside their own file, so the `export` keyword is the only waste (no bundle cost).
  `vercel.json` only matters on Vercel; kept for the documented rollback.

---

## 2026-11-23 — typing test in accounts, typing section on /progress, GA4 quiz metrics — PUSHED

- **Typing test sync** (`d8c7e2b`): typing history (newest 100), weak keys, lesson results and
  settings sync with the learner account. Migration `014-learner-typing.sql` (jsonb `typing`
  column, 100 KB cap) run by the owner; verified, 1 account already holds typing data. The site
  keeps syncing everything else if the column is ever missing.
- **/progress typing section** (`components/typing-progress.tsx`): tests taken, best WPM,
  last-10 averages, typing lessons done, most-missed keys, latest 5 results. Footer note now
  says "saved to your account" when signed in.
- **GA4 custom metrics** added in the property: "Quiz score" (`score`) and "Quiz percent"
  (`percent`), both event scope, from `quiz_complete`. Data appears 24-48 h after new quizzes.
  Not added: custom dimensions for `lesson` / `result` / `locale` (offered).
- **Localhost 500 ("_virtual_~icons ... ENOENT" for the footer icons):** stale dev cache, not a
  code bug. Fix: delete `.next/dev` and `.next/cache`, restart. Probably left by the pre-push
  build worktree sharing `node_modules`; the pre-push routine now clears both afterwards.
- Pushed `35ba602` after rebase onto the daily backup; build + secret grep clean; live rebuild
  took about 13 min, typing section confirmed in the live JS bundle, key pages 200.
- No-push hold re-applies.
- **Google sign-in setup finished (owner, 2026-11-23):** app In production; client has no redirect
  URIs (GIS popup only); Authorized domains = `learncomputer.in` only (Supabase domain removed);
  `learncomputer.in` added as a Search Console Domain property and verified; the Search Console
  owner Gmail is Owner of the "LCA Docs" Cloud project. Branding (logo) under Google review.
  Nothing else pending on Google's side. **Branding verified 2026-11-24** ("Your branding has been
  verified and is being shown to users"): sign-in screen now shows the LCA logo and app name.
- **Page speed (`e7c36e7`):** homepage Lighthouse mobile 44 -> 97-98 on a local `next start`
  build (TBT 3.3 s -> 0.15 s, LCP 7-8.7 s -> 1.4 s); lessons unchanged at 95-97. Live before:
  home 36 mobile / 59 desktop, lesson 83 mobile. Fixes: WebGL effects (ElectricBorder,
  SpecularButton) start only after the first interaction, one per idle period, near the
  viewport (`lib/webgl-ready.ts`; starting after `load` was tried and made TBT worse); hero code
  window tokenized by Shiki on the server (no client Shiki chunk); `hero-in` is transform-only so
  LCP is not delayed by an opacity fade. Not fixed: the Google tag Cloudflare injects
  (`/5oas/`, about 344 KB JS) — a Cloudflare/GTM setting, needs the owner's OK.
- Pushed `bc69bb9`; live Lighthouse after: home mobile 87-88 (LCP 1.4 s, TBT ~0.46 s), desktop 96,
  lesson mobile 84. Remaining TBT: chunk `8732-…` (~720 ms, not yet identified) + the Google tag.
- **Homepage "Learn, one step at a time" path** (local, not pushed): five subject-group steps as
  CSS book icons linked to their group below, plus restyled "Beginner friendly" and "Available in
  Bengali too" cards (the Bengali card links to `/bn`; on `/bn` it offers English). Idea taken
  from the owner's docs-v2 mock. ElectricBorder, StatsElectric and TiltCard removed (owner no
  longer liked the electric boxes); they had no other users.
- Learning path: CSS spark runs along the line and lights each book in turn (5 s loop, off for
  reduced motion); Beginner friendly card icon is now a graduation-cap tile.
- **/progress redesign + monkeytype-style typing stats** (local, not pushed): overview card with
  syllabus ring and icon stat tiles; badges sorted earned-first. Typing section: tests started /
  completed / time typing / est. words, personal bests (15/30/60/120 s, 10/25/50/100 words),
  12-month activity heatmap, speed-over-time chart (each test, average of 10, PB step) with hover,
  speed distribution, highest/average/last-10 stats, results table with "show more" and CSV.
  Data: history entries now also keep raw WPM, seconds and char counts; history cap 100 -> 300;
  new `typing-test-daily-v1` per-day totals (tests, seconds, starts) synced to the account inside
  the existing `typing` jsonb (no migration; ~55 KB worst case vs the 100 KB cap). Days before
  today are rebuilt from saved results. Checked with seeded data on 127.0.0.1 (separate origin;
  `allowedDevOrigins` was added temporarily and reverted).

## 2026-11-21 (night) — learner accounts live: Google + GitHub sign-in (D-144) — PUSHED

**Done (pushed `6002d73..c157e86`)**
- Migration 013 run by the owner: removed the trigger that made every new auth user an active
  editor (would have given lesson-editing rights to every learner), added owner-only
  `learner_progress`. Verified: learners have no profiles row; anon reads 0 rows.
- Sign-in modal (header "Sign in", My account). Google via Google Identity Services
  (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, set in .env.local and Coolify), ID token to Supabase with a
  hashed nonce; no redirect fallback for Google. GitHub via redirect back to the current page.
- Progress sync (browser stays the working copy; merge on first sign-in, checked by
  `scripts/check-progress-merge.mjs`), theme synced via user metadata, sign out, clear account
  data, delete account (`/api/account/delete`, refuses staff). Privacy page has an accounts section.
- Tested by the owner on localhost: GitHub learner (68 lessons merged), new Google learner
  (theme=light synced). Owner deleted the old `editor` staff login in Supabase on purpose.

**Owner-side Google setup (outside the repo)**
- Client: JS origins docs.learncomputer.in, localhost:3000, localhost. Supabase callback to be
  removed from redirect URIs and authorised domains (code no longer needs it).
- Branding verification: first attempt failed "home page website is not registered to you"
  (project then owned only by a Gmail without Search Console ownership). Fix: main Gmail as
  project Owner + verified Search Console owner of a property covering docs.learncomputer.in,
  wait 24 h, reply to the Trust & Safety email. App must be **published** (out of Testing) or
  only test users can use Google sign-in.

**Learned**
- The pre-push build needs the dev server stopped on this PC (OOM with ~2-3.5 GB free).
- The daily backup Action commits to main; fetch + rebase before pushing.

**Next**
- Teacher view (deferred by owner). Page-speed check of the WebGL effects and the modal.

---

## 2026-11-21 (evening) — quizzes for the remaining 17 subjects; privacy + My account

**Done (local, committed, NOT pushed — hold active)**
- Quizzes written to the DB for all 17 remaining categories: basics, office, programming, ai,
  cybersecurity, git, design, ui-ux, photoshop, figma, react, mongodb, freelancing, hosting,
  marketing, seo, career. 439 lessons, 4 questions each, EN + BN. Verified by query: all 730
  published lessons have exactly one quiz in both languages, no duplicates.
  (basics/computer-fundamentals has one too but 308-redirects to basics/what-is-a-computer.)
- Lesson text was dumped per category (anon key, published only) to write questions from the
  actual content; image-only pages (design exercises, photoshop/shortcut-keys) got questions on
  the general topic.
- `write-quizzes.mjs`: opt-in `export const shuffle = true` rotates each 4-option question's
  options by a slug-derived amount (deterministic, EN/BN together) so the correct answer is spread
  across A-D. Used by all 17 new files. True/False questions are left in True/False order.
- /privacy + /bn/privacy and /account + /bn/account (download / clear browser data). See commit 442c486.
- Green done tick for a finished subject (0615f11).

**After the next approved push**
- Run `node scripts/write-quizzes.mjs <cat> --live` for each of the 17 categories above (the data
  cache survives deploys), then spot-check a few pages with curl for "Check your understanding".

**Not done**
- Page-speed check of today's WebGL effects and the motion-based tick (planned before the next push).

---

## 2026-11-21 (later) — homepage refresh, React Bits effects, branched sidebar — PUSHED

**Done (pushed `dbd7e3d..b46cc77`, live after ~7.5 min, verified by curl)**
- Live quiz refresh for the 7 new subjects ran after the earlier push: 498/498 lesson pages
  (EN + BN) show the quiz. The "after the next approved push" item in the entry below is done.
- Rocket band ("from the team behind"): owner's orange reference, inline SVG + CSS, rocket
  rotated inside the SVG (a CSS rotate + drop-shadow filter made it blurry).
- Homepage from the owner's mockup: "Free · Open learning" pill, subjects eyebrow + two-tone
  heading, client search filter over server-rendered cards (`subject-filter.tsx`), wide
  icon-left subject cards, group icons. Hero code window h-64 with hidden scrollbar.
  A stats strip was built then removed at the owner's request; its electric border moved to
  the two feature cards.
- Vendored React Bits components (MIT + Commons Clause, from the repo's `public/r/*-TS-TW.json`
  via `gh api`): `magic/electric-border.tsx` (WebGL2, wrapped theme-aware by
  `magic/stats-electric.tsx`), `magic/specular-button.tsx` (LOCAL change: `href` renders a
  link) on the hero + rocket-band buttons, `magic/status-mark.tsx` (uses `motion`, already a
  dependency) as the lesson-done tick. My own SVG-filter electric border was rejected by the
  owner ("doesn't look good") — use the real components when the owner names one.
- Sidebar lesson lists: BranchedMenu look built on the existing links (the component assumes
  buttons + fixed row height): curved branch per lesson, orange line gliding to the current one.
- Footer: tagline, links, socials from learncomputer.in's footer (YouTube, Facebook, Instagram,
  X). WhatsApp removed at the owner's request.

**Learned**
- Pre-push build without touching the owner's dev server: `git worktree add` a sibling folder,
  copy `.env.local`, junction `node_modules`, build, secret-grep `.next/static`. Remove the
  junction with `rmdir` BEFORE deleting the folder; `git worktree remove --force` left the
  junction behind (node_modules was unharmed).

**Not done / ideas left from the mockup**
- Progress bar under "Next up"; floating tech logos around the hero code window.
- GA4 custom metrics `score` / `percent`: still for the owner to add.

---

## 2026-11-21 — 7 more quiz subjects, badges, GA4 quiz event, phone fixes, lint 0 (D-143)

**Done (local, committed, NOT pushed — hold active)**
- Quizzes written to the DB for css, javascript, php, python, wordpress, sql, nodejs (plus the
  html pilot): 292 lessons / 1,168 questions, EN + BN, verified by query.
- `write-quizzes.mjs <category> [--write|--live]` replaces the html-only script.
- Badges + /progress page; GA4 `quiz_complete`; admin quiz editor uses backticks for code.
- Phone: quiz code chips, XP on phones, 44px tap targets. Lint 67 → 0.
- Live-site fix earlier today: HTML quiz pages revalidated (see 2026-11-20 entry).

**After the next approved push**
- The live site's quiz pages for the 7 new subjects need `node scripts/write-quizzes.mjs <cat> --live`
  for each category (data cache survives deploys). The `lang` highlighting and badges also only
  go live with the push.
- Owner: register lesson/score/result/percent/attempt as custom dimensions in GA4 to see them.

**Not done**
- Quizzes for the other 17 categories (owner: later).

## 2026-11-20 (later) — un-mark, image shimmer, Next subject, quizzes phase 1 (D-142)

**Done (local, committed, NOT pushed)**
- `9f348a8` scrollbar + inline-code radius moved onto design tokens (design-hook findings).
- `e000a24` mark / un-mark a lesson by hand (manual toggle disables auto-complete for that visit).
- `aa62973` shimmer placeholder while lesson images load.
- `45f961e` "Next subject: <category>" when the next lesson starts a new category.
- Quiz phase 1 (D-142): schema, renderer, XP, pass marks complete, header XP badge. Tested on a
  temporary `/dev-quiz` page (deleted): pass 3/4 = +30 XP + lesson complete; retry 4/4 = best
  4/4, no extra XP, confetti. Same-tick double clicks fixed with a ref.

**Problems hit**
- Dev server died twice from Windows memory exhaustion (`VirtualAlloc failed`, then "Jest worker
  encountered 2 child process exceptions"). Not a code bug; restarted with
  `NODE_OPTIONS=--max-old-space-size=6144`.

- `bad291e` quiz phase 2: admin quiz editor + Bengali quiz translation (structure locked to
  English). `node scripts/check-quiz.mjs` passes. Admin UI itself not browser-tested (login).

- `1be939d` Shiki highlighting for code in quiz text. `b1d71b5` IndexNow never fires from
  `next dev` (local revalidate was announcing unchanged live URLs).
- **HTML quiz pilot written to the DB** (`scripts/create-html-quizzes.mjs --write`, `3ccad5a`):
  43/43 lessons, EN + BN, 4 questions each, quiz is the last block, no duplicates (verified by
  query). One lesson hit `fetch failed` on the first run; re-run fixed it (script is idempotent).
  Live site unchanged until push (service-role writes skip the revalidate trigger).

- **Pushed 2026-11-20** (owner-approved, 21 commits, `777645c..3e40b23`). Build + client-bundle
  secret grep clean. After deploy the new code was live but HTML lessons had no quizzes: Next's
  data cache survived the Coolify rebuild. Fixed 2026-11-21 by POSTing `/api/revalidate`
  (`doc:html/<slug>` + path, en and bn) on the live site; curl confirmed 86/86 pages show the
  quiz. Mistake in that step: the path list was built in a way that also ran the quiz script's
  dry run, so ~30 junk paths (e.g. `/html/quizzes,`) were revalidated too, and the live route
  sent them to IndexNow. They 404; no other effect. No-push hold is active again.

**Next**
- Owner to try the admin quiz editor on a draft doc.
- Phase 3: HTML pilot quizzes (needs owner OK before writing to the DB, since it reaches the
  live site — and the live site can't render quizzes until the code is pushed).

## 2026-11-20 — Gamification phase 0: progress ticks + category celebration (D-141)

**Done (local, committed, NOT pushed)**
- `3c34395` localStorage lesson progress: sidebar ticks, per-category ring + count.
- `245b6ba` category-complete confetti + toast, gold ring at 100%.
- `975e2bb` gold ring glow removed (SVG filter drew a square box behind it).
- `bb67df5` continue where you left off: hero button "Continue: <lesson>", progress line,
  done/total rings on home subject cards, ticks on category pages. Last lesson in
  `lca-last-v1`. Counts use real doc paths, not URL prefix. No new section, so no layout shift.
- `254184b` hero button fixed to "Continue learning"; lesson title moved to a "Next up" line
  (long titles were wrapping the button row).
- `0166cfa` daily streak: header flame from 2 days, one grace day per 7 days, pop on bump,
  toast every 7th day (portalled: the header's backdrop-blur traps `fixed` children).
  `lca-streak-v1`; rules in `lib/streak.ts`, check with `node scripts/check-streak.mjs`.
- Verified in Chrome on localhost: tick animates only for the just-finished lesson; React 28/28
  fired confetti + toast; reload did not re-fire. Test entries removed from the browser's
  localStorage afterwards (the owner's own progress kept).
- `tsc` clean. ESLint: one existing error in `sidebar-nav.tsx` (`set-state-in-effect`, line 39),
  not from this change.

**Next / open**
- Owner to try it on localhost, then decide: un-mark toggle? Quizzes (see D-141).
- Dev server hit "process out of memory" once; restarted with `NODE_OPTIONS=--max-old-space-size=6144`.

## 2026-11-19 (evening) — Docs tracking cleaned up (D-140)

- GTM v29 published + new GA4 stream Docs (G-XTBB1C05FC). Docs now loads only GA4; Facebook
  Pixel, Google Ads and the second GA4 gone from docs, main site unchanged. Verified live.
- Cloudflare RUM left on (per-host exclusion needs Pro). See D-140 for the no-transform option.
- Hero dots tuned twice (subtler resting dots, softer hover). Still unpushed: React Bits look
  commits (D-139 and follow-ups).

## 2026-11-19 (later) — React Bits look (D-139)

**Done (local, committed, NOT pushed)**
- GradientWaves hero (deferred load, cycling presets, orange first), reactbits.dev dark/light
  neutrals, React Bits button motion. See D-139 for files and the measurement.
- Checked visually: homepage light + dark, a lesson page dark, 404 page buttons.

**Next / open**
- Push when the owner approves; then re-run PageSpeed/GTmetrix on the live site.
- Not done: their hero's code panel with live preset picker / scrub values; accent following the
  wave color (owner chose to keep orange as the accent).

## 2026-11-19 — PageSpeed drop investigated (mobile 49, LCP 10.3s, TBT 990ms)

**Done (local, not committed, not pushed)**
- Removed `@vercel/analytics` and `@vercel/speed-insights` (their scripts 404 now → console errors).
- `components/magic/animated-code.tsx`: was `import('shiki')` + `codeToHtml` on every typed
  character, swapping in a new `<pre>` each ~30ms forever, so Lighthouse kept moving LCP. Now
  fine-grained shiki (core + JS engine, 7 langs, 2 themes), one tokenize per snippet, typing slices
  tokens; first snippet starts fully typed in the server HTML. Local Lighthouse mobile on `/`:
  LCP 11.6s → 3.9s (LCP element is now the hero `<h1>`), score 37 → 60.
- Did NOT add Google Analytics: it is already live. Since the docs host became Cloudflare-proxied,
  Cloudflare injects a Google tag gateway (`/5oas/`, GTM-PBXQZ76: GA4 G-VG3N8NBPFH + G-K1JDXRD7ML,
  Google Ads remarketing, Facebook Pixel) plus Cloudflare Web Analytics and RUM. ~580 KB of
  third-party script; `/css` lesson: TBT 990ms live vs 180ms on the same build without it.
  This is the main hosting-related cause of the drop. Fixing it is a Cloudflare dashboard choice.

- Pushed (approved) as 3 commits. GTmetrix after deploy: LCP 1.6s, TBT 916ms, score 58.
- The tag injection is Cloudflare **Google tag gateway** (Web tag management, zone
  learncomputer.in, GTM-PBXQZ76, path `/5oas`). It is zone-wide (no per-hostname option), so it
  also serves the main site: do not turn it off. Owner chose GA4 only on docs; that has to be done
  in GTM with a hostname exception trigger on the other tags (Google sign-in needed, owner's step).
- Command menu now loads the search index on first open (was 2 uncacheable POST server actions
  on every page view). Committed locally, not pushed.

**Next / open**
- Owner: GTM exception trigger `Page Hostname equals docs.learncomputer.in` on Facebook Pixel,
  Google Ads and the GA4 tag that is not for docs; then publish the container.
- Home TBT still ~1.5s locally: hydration of the hero/subject client components (MagicCard,
  TiltCard, ProximityGrid, DotGridBackground). Next target if the score still matters.

## 2026-11-18 / 19 — Hosting moved off Vercel to self-hosted Coolify (Oracle Cloud free VM)

**Done (no code changes, nothing pushed)**
- Vercel Hobby limits were exceeded again (ISR Reads 1.2M/1M, CDN Requests 1.1M/1M; project
  paused). Site moved to the owner's Oracle Cloud Always Free VM, deployed with Coolify from the
  public GitHub repo (Railpack build, `next start`, port 3000). See D-138.
- Env vars pasted into Coolify by the owner from `.env.local`. Cloudflare DNS `docs` changed from
  the Vercel CNAME to a proxied A record → the VM. Origin uses a Cloudflare Origin certificate,
  SSL Full (strict) for this host, and accepts only Cloudflare traffic.
- Caching: server sends `s-maxage=60` (Next sent a year); Cloudflare cache rules: pages follow the
  origin header, `/admin*` and `/api/*` bypass. Found and fixed on the way: the zone's old
  WordPress "Cache HTML" rule was caching the docs admin pages, and the zone's Browser Cache TTL
  rewrote `max-age` to a year.
- GitHub push webhook → Coolify for auto-deploys (every push rebuilds, ~12 min, no downtime).
- Checked live: pages, tools, redirects (`/box-model` 308), sitemap, robots, 404, admin login.

**Next / open**
- Remove `@vercel/analytics` and `@vercel/speed-insights` on the next approved push (they now do nothing).
- Optional: disconnect the GitHub integration in the Vercel project so pushes stop building there too
  (keep the project itself as the DNS rollback for now).
- `docs/POST-DEPLOY-TODO.md` section 4 (Vercel usage check) is obsolete.

---

## 2026-11-12 (later) — Protocol Visualizer: isometric scene, 32 more protocols, menu link

**Done (uncommitted, unpushed)**
- User feedback on the first version: animation looked flat next to the reference site, wanted
  the remaining protocols, and the tool in the menu.
- **Scene rebuilt as isometric** (`components/tools/protocols-scene.tsx`, own artwork drawn
  from one `Prism` helper — no image assets): floor grid, shaded 3D devices (laptop, phone,
  router, switch, access point, server, cloud, box, plus icon badges), a camera that glides
  and zooms to the current step (animated `viewBox`), typed call-out bubbles on device-only
  steps, a floating packet cube with shadow and trail, marching dashes on the active route,
  broadcast ripples, devices dropping in when the lesson changes. Honours reduced motion.
  A toggle switches between "follow the action" and "show whole network".
- **Engine made data-driven** (`lib/protocols/net.ts`): each lesson now carries its own
  topology (nodes on a floor grid + links); routes are found breadth-first. Hosts, packet
  assembly, a TCP `conversation()` helper that keeps seq/ack consistent, IPv6 builders.
- **38 lessons** in `lib/protocols/lessons/` — `core.ts` (the original 6), `network.ts` (IP,
  IPv6, ICMP, NTP, BGP, Ethernet+ARP, Wi-Fi, PPPoE, IGMP), `web.ts` (WebSocket, QUIC, DoH,
  proxies, SOCKS5, captive portal, WebRTC, SIP, RTSP, RTMP), `files.ts` (SMTP, IMAP, POP3,
  FTP, SMB, Modbus), `security.ts` (TLS, SSH, DNSSEC, WPA3, RADIUS/802.1X, WireGuard,
  IPsec). All EN + BN. Four categories with filter chips and a search box; the chosen lesson
  lives in the URL hash (`/tools/protocols#bgp`).
- Shell split: `protocols-demo.tsx` (browser + player), `protocols-inspector.tsx`.
- **Menu:** `scripts/add-protocols-nav.mjs` inserted a `nav_items` row under Tools
  (sort_order 28) in the live Supabase DB; it is idempotent. Local `nav` cache busted via
  `/api/revalidate`; the mega menu shows it under "JS Visualizers" in EN and BN. `/tools`
  index already listed it.
- Verified: `tsc` clean, `eslint` clean on the new files. A scratch self-check over all 38
  lessons: 191 packets, 0 failures — every step's nodes exist and are linked, every packet
  step has bytes and a label, every text has EN and BN, every byte is 0–255; the 169
  Ethernet+IPv4 packets pass IPv4 header checksum, total length, and TCP/UDP/ICMP/IGMP
  checksums; 14 protocol-specific length fields spot-checked (NTP 48, WireGuard 148/92, BGP,
  IPv6, Modbus, SMB, SSH padding, STUN, RADIUS, DNS, IKE, QUIC). Checked in Chrome in EN and
  BN (DNS, WebRTC, BGP).

- **Bundle size:** with all 38 lessons imported up front the tool's own chunk was 94 KB
  gzipped. Now the first six lessons ship with the page (page-specific JS ≈ 33 KB gz) and
  the other 32 load in the background after first paint as four chunks (≈ 66 KB gz total) —
  `FIRST_LESSONS` / `loadAllLessons()` in `lib/protocols/lessons/index.ts`.
- `next build` passes; both routes are `○` static. One build attempt died with a Node
  fatal error in the build worker (no code error in the log); it passed on retry with
  `NODE_OPTIONS=--max-old-space-size=4096`. Whether Vercel's builder needs the same is
  unknown — watch the first deploy.
- **Not verified in a browser after the background-loading change:** the Chrome extension
  disconnected. Before that change, all 38 lessons, the camera, call-outs, packet flight
  and the menu were checked in the dev server. Still to confirm on the production build:
  the list grows from 6 to 38, and a direct link such as `#wireguard` opens that lesson
  once it has loaded.

**Honest limits of the lesson data**
- Keys, signatures and ciphertext are deterministic stand-in bytes of the right length; long
  payloads (certificates, video, RTMP handshake blocks, QUIC Initial padding) are shortened.
  Each such field says so in its note, and the caption under the inspector says so too.
- Some messages are simplified and say so: SMB2 bodies, SSH KEXINIT (3 of 10 name lists),
  IKE payloads, TCP headers without options, IGMP without the router-alert IP option.
- The 22 packets that are not Ethernet+IPv4 (ARP, IPv6/ICMPv6, 802.11, PPPoE, EAPOL) are
  not covered by the generic checksum check; ICMPv6 checksums are computed but not
  independently verified.
- The Bengali text was written in one pass and has not been reviewed by a native reader.

**Not done / open**
- Not committed, not pushed (no-push hold; Vercel is paused until 2026-12-10 anyway).
- The live site's menu cache is not revalidated — it will pick up the new row on the next
  deploy or `nav` revalidation.
- No "sequence diagram" view (the reference site has one). Light theme and phone width still
  unchecked.
- `impeccable` design hook flags 10–12px text inside the SVG scene; those are drawing units
  that scale with the camera, so left as is.

---

## 2026-11-12 — Vercel paused the site; usage diagnosed and two code fixes made

**Update, same day:** user turned on Vercel Bot Protection (Challenge) and AI Bots blocking
(confirmed in the dashboard after a reload), fixed the UptimeRobot interval, and asked for a
commit and push. Everything below plus the 2026-11-11 protocol tool was committed and pushed
to `main`. Where an entry below says "uncommitted" or "local only", that was true when
written. The no-push hold applies again from here — ask before the next push.

**What happened**
- Vercel paused the deployment on 2026-11-10 for exceeding Hobby fair-use limits; the pause
  ends 2026-12-10 unless upgraded to Pro. Last 30 days: CDN requests 1.5M / 1M, ISR reads
  1.8M / 1M, Fast Origin Transfer 14.9 / 10 GB, Fluid Active CPU 4h39m / 4h. Function
  invocations (683K / 1M) and ISR writes (97K / 200K) were under.

**Diagnosis (Vercel dashboard, read-only)**
- Web Analytics: only 6,504 page views / 5,355 visitors in those 30 days — roughly 230
  requests per page view. 75% of visitors Singapore, 91% desktop, 93% bounce, top referrer
  `aocr.org` (472) — much of even the counted traffic looks automated.
- Firewall: Bot Protection **inactive**, 0 custom rules. Traffic still arriving while paused
  is datacenter networks (Facebook, Amazon, Tencent, DigitalOcean) and UptimeRobot.
- Hobby Observability keeps 12 hours only, so there is no per-path breakdown of the month.
- Measured locally on a production build: hovering ONE sidebar link fires **6** prefetch
  requests (Next 16 prefetches per route segment). With the default viewport prefetch, a
  lesson page with ~20 visible sidebar links would fire on the order of 100+ requests per
  page view — that alone is consistent with the ~230 requests per page view above. The
  "before" figure was not measured directly.

**Done (uncommitted, unpushed)**
- `components/hover-link.tsx`: drop-in for `next/link` that prefetches on hover / focus /
  touch only. Swapped in via the import line in `sidebar-nav`, `site-nav`,
  `mobile-menu-drawer`, `home-content`, `tools-index`, `lesson-pagination`, `site-header`,
  `category-content`. Verified on `next build` + `next start`: `/css/intro` loads with **0**
  prefetch requests (112 internal links on the page); hovering a sidebar link prefetches it;
  clicking navigates.
- `proxy.ts`: lesson paths already confirmed as published are remembered per server instance
  for 10 minutes, so repeat hits skip the two cache reads (was ~2 ISR reads per lesson
  request). Only "yes" answers are remembered. Verified: real lesson 200, `/bn/` lesson 200,
  unknown slug 404, unknown category 404 — in dev and in the production build.
- `next build` passes; `/tools/protocols` and `/bn/tools/protocols` are `○` static (closes
  that open item from the 2026-11-11 entry).

**Not done / open**
- Vercel Firewall: turn on Bot Protection + AI-bot blocking, and add a challenge rule for the
  worst datacenter networks. Left for the user — it is an account security setting.
- UptimeRobot interval (~195 requests/day) — user's own account.
- Vercel Analytics / Speed Insights left in place on purpose: they are a small share of
  requests and the analytics numbers are what made this diagnosis possible.
- Whether a push builds while the team is paused is unverified. Either way the site stays
  unreachable until the pause ends or the plan is upgraded.
- Cloudflare was discussed as an alternative host (Workers via OpenNext; likely needs the
  $5/month plan; untested). No decision taken.
- Pre-existing lint errors in `site-nav.tsx` and others (7 problems, `set-state-in-effect`)
  are unrelated and untouched.

---

## 2026-11-11 — Network Protocol Visualizer built at `/tools/protocols` (local only)

**Done**
- User asked for a clone of https://protocol-explorer-alpha.vercel.app/ ("Protocol
  Explorer" by Dilum Sanjaya — not the user's site, no public repo or licence found in its
  bundle). Agreed approach: an **original** tool with the same kind of mechanics, own
  design, own lesson text written from the public RFCs — not a copy of that site's text,
  artwork or name. Built inside `/tools`, first 6 protocols.
- New tool: `/tools/protocols` and `/bn/tools/protocols`. Lessons: DHCP, DNS, TCP, HTTP,
  HTTPS (TLS 1.3), UDP. Animated network diagram (laptop → router → internet → DNS resolver
  / web server), step list that doubles as a scrubber, play/pause/replay/speed, ← → keys,
  reduced-motion support, and a packet inspector: fields grouped by layer, hover a field or
  a byte to see what it means, raw hex view.
- Files: `lib/protocols/packet.ts` (byte builders + real RFC 1071 checksums),
  `lib/protocols/lessons.ts` (lesson scripts, EN + BN inline next to the packet data),
  `lib/protocols-i18n.ts` (UI strings), `components/tools/protocols-demo.tsx`, the two
  `page.tsx` routes. Registered in `app/sitemap.ts`, `lib/tools-index-i18n.ts`,
  `components/tools-index.tsx`, `lib/nav-megamenu.ts` (JS Visualizers group), `docs/TOOLS.md`.
- Verified: `tsc` and `eslint` clean; a scratch script checked all 27 packets — IPv4 header
  checksum, TCP/UDP checksum, IP total length, UDP length and TLS record/handshake lengths
  all validate. Both routes return 200 with lesson text in the server HTML; checked in
  Chrome in EN and BN, no console errors.

**Not done / open**
- **Not committed, not pushed** (no-push hold stands). No `nav_items` row added in the live
  DB, so the tool is not in the header menu yet — it is only on the `/tools` index page.
- `next build` was not run, so the route's `○` static status and bundle size against the
  100 KB budget are unchecked.
- Not checked: light theme, phone width.
- The other ~33 protocols on the reference site (QUIC, BGP, Wi-Fi, SSH, SMTP, …) are not
  built; add as new entries in `LESSONS` in batches.
- The tool links to `/basics` because there is no networking lesson category yet.

**Learned**
- `next dev` returned 500 on every page with `ENOENT … _virtual_~icons%2Fsimple-icons%2F
  adobephotoshop.jsx` (unplugin-icons). The icon exists in `@iconify/json`; the cause was a
  stale `.next` dev cache. Stop the server, delete `.next`, restart — fixed.

---

## 2026-09-03 — Session 79 (cont'd 13): 3 useless "syllabus" stub pages removed

**Done**
- User asked what `/css/syllabus` is for, to remove it if useless, and to check other
  subjects for the same pattern. Audited all 5 `syllabus`-slugged docs site-wide:
  css/syllabus (2 blocks, just a sentence pointing to css/intro) and html/syllabus
  (3 blocks, sits at sort_order 1 — top of the sidebar, a fake "file structure" heading
  with no structure shown) were useless. javascript/syllabus (45 blocks, also sort_order
  1) turned out to be the exact dead "Chapter 1, Chapter 2..." table-of-contents stub
  D-63 already flagged and unpublished for react/syllabus back on 2026-07-30 — same
  problem, just never caught in the js category. photoshop/syllabus (9 blocks) actually
  has real content (Photoshop overview + system requirements) — misleadingly named but
  not useless, left alone.
- Verified no other doc or nav_items row links to any of the 3 targets before touching
  anything — zero dead links left behind.
- Unpublished all 3 (`status: 'draft'`) via
  `scripts/unpublish-useless-syllabus-stubs.mjs` — same D-63 pattern (hard-delete is
  blocked for a service-role script by `docs_delete_restore_guard`, unpublishing has
  the identical live-site effect). Verified live: all 3 URLs 404, gone from their
  category sidebars. Added O-34 tracking the eventual `/admin` hard-delete for all 4
  now-unpublished syllabus stubs (css/html/javascript here + react from D-63).

---

## 2026-09-03 — Session 79 (cont'd 15): 4 more ChatGPT infographics added to basics

**Done**
- User dropped 4 new ChatGPT-generated infographics into `.extra-images/basic-computer/`
  (File and Folder Basics, Command Line and Terminal Basics, Git Basics, Generations of
  Computers), asked to identify, rename, and add them with alt text.
- Read each image, matched by content to 4 lessons in `basics` that already existed
  (sort_order 18-21, each with its own isometric hero image already) — turned out
  `basics/file-and-folder-basics`, `basics/command-line-and-terminal-basics`,
  `basics/git-basics`, and `basics/generations-of-computers` all already existed as
  real lessons (a `basics/github-basics` lesson exists too, sort_order 21, but no 5th
  image was supplied for it — left untouched).
- Renamed all 4 source files to descriptive slugs, ran
  `scripts/add-basics-infographics-batch2.mjs` (same pipeline as the original
  add-basics-infographics.mjs — sharp WebP re-encode strips metadata, Cloudinary
  upload, appended as each lesson's newest image, existing hero images untouched).
- Verified live via curl: all 4 lessons now show their original image(s) plus the new
  infographic. Revalidated each doc's own tag locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 14): new "Git & GitHub" category built — 25 lessons, 4 real screenshots

**Done**
- After discussing content ideas from scanning roadmap.sh's full catalog, user asked
  where Git & GitHub would fit (answer: "Start Here" — a fundamental tool, not
  language-specific), then asked to build it, explicitly including other version
  control systems, no Magnific, claude-in-chrome screenshots with personal info hidden.
- **New category `git`** (sort_order 25, "Start Here" group) via
  `scripts/create-git-category.mjs` + `scripts/add-git-nav.mjs` (nav_items row) +
  wiring: `lib/category-icons.tsx` (simple-icons Git logo), `lib/subject-groups.ts`
  ("start" group), `lib/nav-megamenu.ts` (Foundations group + GitBranch hint icon).
- **20 lessons written** via `scripts/create-git-content.mjs`: introduction-to-
  version-control, installing-git, git-basics-init-add-commit,
  checking-status-and-history, gitignore, branching-basics, merging-branches,
  resolving-merge-conflicts, undoing-changes, stashing-changes,
  introduction-to-github, remotes-clone-push-pull, creating-a-github-repository,
  forking-and-pull-requests, github-issues, readme-and-markdown, git-workflows,
  rebasing, other-version-control-systems (SVN/Mercurial/Perforce/CVS + GitLab/
  Bitbucket/Azure DevOps/SourceHut — the "other version control softwares" the user
  asked for), where-this-leaves-you.
- **4 real screenshots** captured live via claude-in-chrome, no Magnific:
  github-repo-page and pull-request from octocat/Hello-World (GitHub's own public
  demo repo), github-issues from microsoft/vscode's public issues list — all three
  fully public, zero login/personal data, cropped to exclude even the logged-in
  top-nav avatar. The 4th, creating-a-github-repository, is the one unavoidably
  logged-in screen ("Create a new repository") — the Owner/username field
  region-blurred via sharp before upload, same recipe as the Google Drive filename
  blur from D-107. Appended via `scripts/add-git-real-screenshots.mjs`.
- **Mid-build, user sent a second, more detailed roadmap.sh "Git and GitHub" PDF**
  ("also use this as your guide") — audited the 20 already-built lessons against it
  after finishing the screenshots. Found 5 more real gaps: HEAD/detached HEAD
  (referenced via the `<<<<<<< HEAD` conflict marker since lesson 8, never explained),
  cherry-picking, `git commit --amend`, tagging & GitHub Releases, adding
  collaborators, GitHub Pages. Everything else on that fuller PDF (hooks, reflog,
  bisect, worktree, LFS, submodules, GitHub CLI, Actions/CI-CD, REST/GraphQL API,
  webhooks, Copilot/Codespaces/Sponsors/Classroom, Organizations/Teams) matched that
  PDF's own "Advanced Git Topics" tier — same boundary as every other gap batch
  today, left out. User picked "build all 5."
- **5 more lessons** via `scripts/create-git-content-batch2.mjs`:
  head-and-detached-head, cherry-picking-and-amending, tagging-and-releases,
  adding-collaborators, github-pages. `where-this-leaves-you` bumped 21→26 (had
  already been bumped once to 21 by the first batch) to stay the closer.
- **Category is now 25 lessons total.** Verified live throughout: category page,
  content checks, closing order, bn translations, all 4 images rendering — all
  confirmed via curl at each stage. Revalidated `nav`, `categories-list`,
  `sidebar:git`, `search-index`, and every touched doc's own tag locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 12): mongodb extended with 4 gap-filling lessons

**Done**
- User shared a thirteenth roadmap.sh PDF ("MongoDB"), asked whether it's all covered.
  4 gaps found within app-developer scope: array/pattern query operators ($all/
  $elemMatch/$size/$regex), bulkWrite(), multi-document transactions (with a read/
  write concerns note folded in), specialized indexes (text/geospatial/TTL). Replica
  sets, sharding, enterprise auth (X.509/Kerberos/LDAP), and encryption judged ops/
  infra/enterprise territory — same boundary as every PDF check today.
- User picked "build all 4" over AskUserQuestion.
- **4 lessons added** to `mongodb` (sort_order 22-25, en+bn) via
  `scripts/create-mongodb-gap-content.mjs`: array-and-pattern-query-operators,
  bulk-operations, transactions, specialized-indexes.
  `mongodb/where-this-leaves-you` bumped 22→26 so it stays the closer (same pattern as
  react/nodejs/python).
- Matched this category's house style (mongosh shell syntax) and Bengali convention.
- Verified live via curl: content checks pass (elemMatch, commitTransaction,
  2dsphere all found), closing order correct, bn confirmed. Revalidated
  `sidebar:mongodb`, `search-index`, and where-this-leaves-you's own tag locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 11): python extended with 9 gap-filling lessons

**Done**
- User shared a twelfth roadmap.sh PDF ("Python"), asked whether it's all covered.
  Checked actual content — `with open` and `import re` both appear constantly but
  neither context managers nor regex were ever taught as topics.
- 9 gaps found: decorators, context managers (`__enter__`/`__exit__`), regular
  expressions, recursion, concurrency (threading/asyncio/GIL), testing (built-in
  `unittest`, mirroring the node:test discipline from the Node.js batch), JSON
  handling, virtual environments (mentioned only as a where-to-go-next pointer, never
  taught), and deeper type hints. The PDF's own separate "Data Structures &
  Algorithms" branch (arrays/linked lists/heaps/BST/sorting algorithms) judged DSA
  territory, distinct from "Learn the Basics" in the PDF's own layout, left out.
  Package manager alternatives, formatters, doc generators, and frameworks judged
  ecosystem-choice/tooling, same boundary used across every PDF check today.
- User picked "build all 9" over AskUserQuestion.
- **9 lessons added** to `python` (sort_order 28-36, en+bn) via
  `scripts/create-python-gap-content.mjs`: decorators, context-managers,
  regular-expressions, recursion, concurrency-threading-and-asyncio,
  testing-with-unittest, working-with-json, virtual-environments,
  type-hints-in-depth. `python/where-to-go-next` bumped 28→37 and
  `python/practice-projects` bumped 29→38 so practice-projects stays the true final
  capstone lesson — same "keep the closer last" pattern as the react/nodejs batches.
- Matched this category's established house style (see
  python/iterators-and-generators) and Bengali transliteration convention.
- Verified live via curl: content checks pass (functools.lru_cache,
  requirements.txt, GIL all found), category page shows correct closing order, bn
  confirmed. Revalidated `sidebar:python`, `search-index`, and both bumped lessons'
  own tags locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 10): nodejs extended with 8 gap-filling lessons

**Done**
- User shared an eleventh roadmap.sh PDF ("Node.js"), asked whether it's all covered.
  Checked actual content, not keyword hits — many apparent "ejs" mentions turned out
  to be false positives matching "nod**ejs**" inside Cloudinary image publicIds, not
  the EJS template engine; the REST API lesson's one "authentication" mention was a
  forward-pointing aside, never actually taught.
- 8 gaps found: authentication (JWT + bcrypt), testing (taught with Node's own
  built-in `node:test` rather than picking Jest vs Vitest), logging, concurrency
  beyond the event loop (child_process/worker_threads/cluster), making HTTP requests
  (taught with Node 18+'s built-in global `fetch` rather than axios), process.nextTick/
  setImmediate, template engines (EJS as one concrete example), garbage collection &
  memory leaks. ORMs judged library-choice territory matching
  connecting-to-a-database's existing driver-level approach; pm2 already covered in
  Hosting & Deployment's Node.js lesson; CLI-interactivity packages judged
  ecosystem-choice, same boundary as UI libraries in earlier PDF checks today.
- User picked "build all 8" over AskUserQuestion.
- **8 lessons added** to `nodejs` (sort_order 26-33, en+bn) via
  `scripts/create-nodejs-gap-content.mjs`: authentication, testing-nodejs-applications,
  logging-in-production, concurrency-child-process-worker-threads-cluster,
  making-http-requests-with-fetch, process-nexttick-and-setimmediate,
  template-engines-with-ejs, garbage-collection-and-memory-leaks.
  `nodejs/where-this-leaves-you` bumped from sort_order 26 to 34 so it stays the
  closing lesson (same pattern as the react gap batch).
- Matched this category's established house style (see nodejs/event-loop) and Bengali
  transliteration convention.
- Verified live via curl: content checks pass (jwt.sign, response.ok,
  MaxListenersExceededWarning all found), category page shows correct closing order,
  bn confirmed. Revalidated `sidebar:nodejs`, `search-index`, and
  where-this-leaves-you's own tag locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 9): react extended with 3 core gaps; ecosystem branches declined as intentionally optional

**Done**
- User shared a tenth roadmap.sh PDF ("React"), asked whether it's all covered. This
  PDF is explicitly an ecosystem/library map — nearly every branch labeled "Personal
  Recommendation," "Alternative Option," or "order not strict" (UI kits, state-mgmt
  libraries, routers, testing frameworks, GraphQL clients, animation libraries,
  meta-frameworks, React Native) — consciously optional-by-design, same boundary
  pattern as the WordPress/CSS/PHP gap batches' excluded advanced tracks, not gaps.
- 3 real gaps found within core React itself: `useReducer` (not covered at all),
  Suspense/`React.lazy` code-splitting (not covered), using TypeScript with React (only
  a passing mention in react/where-to-go-next, never taught). Render Props and HOCs
  judged legacy/superseded by hooks — same spirit as the PDF's own Class Components
  caveat — and left out.
- User picked "build all 3" over AskUserQuestion.
- **3 lessons added** to `react` (sort_order 25-27, en+bn) via
  `scripts/create-react-gap-content.mjs`: usereducer, suspense-and-code-splitting,
  using-typescript-with-react. `react/where-to-go-next` bumped from sort_order 25 to
  28 so it stays the closing lesson.
- Matched this category's established house style (see react/custom-hooks) and Bengali
  transliteration convention.
- Verified live via curl: category page shows correct order (3 new lessons, then Where
  to Go Next last), content checks pass (dispatch, React.lazy, ReactNode all found), bn
  confirmed. Revalidated `sidebar:react`, `search-index`, and where-to-go-next's own
  tag (sort_order changed) locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 8): sql extended with 6 gap-filling lessons

**Done**
- User shared a ninth roadmap.sh PDF ("SQL"), asked whether it's all covered. Checked
  actual lesson content and headings, not keyword hits — e.g. sql/ddl covers CREATE/
  DROP/TRUNCATE/ALTER with PRIMARY KEY inline, but FOREIGN KEY/UNIQUE/NOT NULL/CHECK
  never appear anywhere; sql/joins covers only INNER/LEFT/RIGHT/FULL, never SELF or
  CROSS.
- 6 gaps found — presented to user, picked "build all 6" over AskUserQuestion.
- **6 lessons added** to `sql` (sort_order 17-22, en+bn) via
  `scripts/create-sql-gap-content.mjs`: data-constraints (FOREIGN KEY/UNIQUE/NOT NULL/
  CHECK), self-and-cross-joins, conditional-expressions (CASE/COALESCE/NULLIF),
  transactions-acid-and-isolation-levels (TCL already covered the commands, never the
  theory), relational-database-concepts (RDBMS/SQL vs NoSQL — intro-level grounding,
  links out to the MongoDB course), query-optimization-techniques (expands
  beyond-the-basics' light EXPLAIN mention into indexing/join/subquery/projection
  technique). PIVOT/UNPIVOT and Dynamic SQL judged niche/vendor-specific (mostly
  T-SQL) and left out, same boundary pattern as every other gap batch today.
- Matched this category's own established per-topic pattern (heading + intro +
  example + bullet summary + "Common Mistake" warning callout, closing "At a Glance"
  table — see sql/tcl, sql/ddl, sql/beyond-the-basics) and its Bengali
  transliteration convention, verified against sql/tcl.
- Verified live via curl: category page lists new titles, content checks pass
  (FOREIGN KEY, Serializable both found), bn translation confirmed. Revalidated
  `sidebar:sql` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 7): Linux lesson massively expanded; cybersecurity-professional PDF declined as out of scope

**Done**
- User shared a seventh and eighth PDF together — roadmap.sh "Cyber Security" and
  "Linux" — asked whether the cybersecurity one is covered, and separately asked to
  expand the Linux CLI lesson using the Linux PDF "as long as possible," explicitly
  permitting a URL slug change since the site isn't launched yet.
- **Cybersecurity PDF: declined, not built.** Unlike every other PDF checked today,
  this one is a full professional/certification roadmap (CompTIA A+/Network+/Security+,
  CEH, SOC analyst tooling, SIEM/SOAR, cloud security architecture, penetration
  testing, cryptography internals, incident-response process) — a fundamentally
  different audience than this site's course, which is scoped for students/freelancers
  protecting themselves day-to-day (D-108). Reported as an audience mismatch rather
  than a lesson-by-lesson gap list; nothing built, not treated as a real gap.
- **cybersecurity/linux-terminal expanded from 15 blocks to 76 blocks** and **renamed**
  to `cybersecurity/linux-command-line` (title: "The Linux Command Line — A Practical
  Deep Dive"), via `scripts/expand-linux-lesson.mjs` — an UPDATE on the existing doc row
  (same id/sort_order/category, doc_translations followed automatically), not a
  delete+insert. New sections: directory hierarchy, file ops, viewing/editing (cat/
  less/head/tail/nano/vim basics), redirects & the 3 I/O streams, text processing
  (grep/awk/sed/cut/sort/uniq), permissions & ownership (expanded), archiving (tar/
  zip), finding files, process management (expanded, + background/foreground jobs),
  users & groups (+ sudo), package management (apt/dnf/pacman), systemd service
  management, environment variables/PATH, networking (expanded), disks/filesystems,
  shell scripting basics (variables/conditionals/loops), troubleshooting/server review,
  and a full command reference table. Deliberately excluded (noted in a closing
  callout, not silently cut): Docker/containers, LVM, deep TCP/IP/Netfilter internals,
  boot process — DevOps/sysadmin-specialist territory outside this course's CLI-
  literacy scope.
- Verified live: new path returns 200 with both content checks passing, **old path
  correctly 404s** (no redirect needed — site isn't launched, no external links to
  break, matches D-59's precedent that pre-launch URL changes don't need redirects),
  sidebar link updated to the new path automatically, bn translation confirmed.
  Revalidated the old tag, new tag, `sidebar:cybersecurity`, and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 6): javascript extended with 7 gap-filling lessons

**Done**
- User shared a sixth roadmap.sh PDF ("JavaScript"), asked whether it's all covered.
  Checked actual content, not keyword mentions — e.g. "...args" appeared once,
  incidentally, inside javascript/es6-and-modern-features, but rest/spread syntax was
  never taught as its own topic.
- 7 gaps found, two notable: the site ships dedicated **Event Loop** and **Recursion**
  visualizer tools (`/tools/event-loop`, `/tools/recursion`) with no lesson anywhere
  teaching the concept either one visualizes — same "tool without a lesson" pattern as
  the CSS batch's Flexbox/Grid/Animation/Clamp tools (D-113). The other five: Map/Set/
  WeakMap/WeakSet, generators/iterators, prototypes/prototypal inheritance (the Classes
  lesson teaches `class` syntax but never the prototype chain underneath), rest/spread
  operators, and memory management/garbage collection (only "memory leak" was mentioned
  in passing, never the underlying model).
- User picked "build all 7" over AskUserQuestion.
- **7 lessons added** to `javascript` (sort_order 29-35, en+bn) via
  `scripts/create-javascript-gap-content.mjs`: the-event-loop, recursion,
  prototypes-and-prototypal-inheritance, generators-and-iterators, maps-and-sets,
  rest-and-spread-operators, memory-management-and-garbage-collection. The event-loop
  and recursion lessons each close with a callout pointing at their matching site tool.
- Matched the old category's terse W3Schools-style tone (`<hr>` separators, short
  paragraphs) since javascript was part of the original Jekyll site, unlike php/
  wordpress. Bengali matches that category's script-transliteration convention,
  verified against javascript/closures bn.
- Verified live via curl: category page lists new titles, content checks pass
  (microtask, Object.create both found), bn translation confirmed. Revalidated
  `sidebar:javascript` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 5): wordpress extended with 5 in-scope gap lessons

**Done**
- User shared a fifth roadmap.sh PDF ("WordPress"), asked whether it's all covered.
  Unlike the prior four PDF checks, this category's scope was **already deliberately
  locked down by the user** (D-65): custom classic theme development only — explicitly
  no Gutenberg/Block themes/FSE, no page builders, no plugin-dev deep dive, no security
  hardening/performance/DevOps. The PDF is a full WordPress *developer* roadmap; nearly
  all of it (Block themes, REST API, OOP/Composer for WP, headless WP, multisite,
  WP-CLI, career growth, hosting) is out of that scope on purpose, not a gap.
- Still found 5 real gaps **within** the D-65 scope, verified by content: `add_action()`/
  `add_filter()` are already used incidentally in 4+ existing lessons but the hook
  system itself (actions vs. filters, `do_action()`/`apply_filters()` for custom hooks)
  is never explained — same "used but never taught" pattern as the html/css/php gap
  batches. Shortcodes, child themes, and widgets/sidebars weren't covered at all.
  Nonces were missing as the input-side counterpart to the existing
  escaping-sanitizing lesson's output-side security.
- Presented findings with the D-65 scope explicitly named up front (so the user wasn't
  re-litigating an already-closed scope decision); picked "build all 5" over
  AskUserQuestion.
- **5 lessons added** to `wordpress` (sort_order 27-31, en+bn) via
  `scripts/create-wordpress-gap-content.mjs`: wordpress-hooks-actions-and-filters,
  shortcodes, child-themes, widgets-and-sidebars, nonces-and-form-security.
- Matched this category's own modern house style (moderate prose, code, callouts — see
  wordpress/escaping-sanitizing) and its Bengali transliteration convention, verified
  against that same lesson.
- Verified live via curl: category page lists new titles, content checks pass
  (apply_filters, wp_verify_nonce both found), bn translation confirmed. Revalidated
  `sidebar:wordpress` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 4): php extended with 12 gap-filling lessons — security was the standout gap

**Done**
- User shared a fourth roadmap.sh PDF ("PHP"), asked whether it's all covered. That PDF
  is really a full Backend Development roadmap for PHP — roughly half of it (Laravel/
  Symfony, PHPUnit/Pest, PHPStan/Psalm, Xdebug, ORM, connection pooling, migrations,
  MySQLi, PHP-FPM, opcode caching, PSR-FIG) is tooling/ops scope, judged out of core-PHP
  scope the same way the CSS batch excluded Sass/BEM/PostCSS.
- Most important single finding across all four PDF checks today: **no PHP security
  lesson existed at all** — no SQL injection prevention (beyond an incidental "prepared
  statement" mention in mysql-querying, never framed as security), no XSS, no CSRF, no
  password hashing. Flagged as the standout gap when presenting findings.
- 12 gaps found — presented to user, picked "build all 12" over AskUserQuestion.
- **12 lessons added** to `php` (sort_order 30-41, en+bn) via
  `scripts/create-php-gap-content.mjs`: match-expression-and-null-safe-operator,
  anonymous-functions-and-closures (closures/callbacks/recursion/variadic/named args),
  php-security-basics (given real depth — SQL injection, XSS, CSRF, password_hash),
  oop-static-members, oop-traits, oop-namespaces, oop-magic-methods, oop-polymorphism
  (+ type declarations + a DI note), composer-and-autoloading, json-processing,
  curl-requests, environment-variables.
- Matched this category's own modern house style (php/oop-* lessons) since PHP was never
  part of the original Jekyll site — unlike the html/css gap batches, this is extending
  2026-07-era newly-authored content, not old migrated content. Bengali matches this
  category's script-transliteration convention (verified against php/oop-inheritance bn).
- Verified live via curl: category page lists new titles, content checks pass
  (password_hash, PSR-4 both found), bn translation confirmed. Revalidated
  `sidebar:php` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 3): css extended with 14 gap-filling lessons — biggest gap of the three

**Done**
- User shared a third roadmap.sh PDF ("CSS"), asked whether it's all covered. This was
  by far the biggest gap of the three PDFs checked this session: the CSS category (35
  migrated lessons) never taught Flexbox, Grid, Transitions, Animations, Transforms,
  Media Queries, CSS Variables, or calc()/clamp() functions **at all** — despite the
  site shipping dedicated Flexbox Playground / Grid Generator / Animation editor / Clamp
  *tools* that assume this knowledge. Verified by content (e.g. `transform:` only
  appeared once, inside `css/align`, as a one-off `translate()` centering trick — never
  taught as its own topic; "attribute selector" was only a passing mention inside
  `css/form`).
- 9 major + 5 minor gaps found — presented to user, picked "build major + minor, all
  ~14" over AskUserQuestion (everything except the PDF's own separate "Continue
  Learning" advanced tracks — Sass, BEM, PostCSS, CSS-in-JS, CSS Modules — out of
  core-CSS scope).
- **14 lessons added** to `css` (sort_order 36-49, en+bn) via
  `scripts/create-css-gap-content.mjs`: flexbox, grid, transforms, transitions,
  animations, media-queries, variables, functions (calc/min/max/clamp),
  attribute-selectors, multicolumn-layout, google-fonts, font-shorthand,
  responsive-typography, css-accessibility-and-performance. Flexbox/Grid/Animations/
  Functions lessons each end with a callout pointing at the matching site tool (Flexbox
  Playground, Grid Generator, Animation editor, Clamp tool) — first time any lesson on
  the site cross-references a `/tools/` page; no existing convention for this, so it's
  plain-text mention only, no link, kept minimal.
- Matched the old category's terse W3Schools-style tone (one heading + one code example
  per property/value, `<hr>` separators) at a similar density to existing complex
  lessons like `css/positioning` (not the exhaustive 46-62 block outliers like
  `css/text`/`css/table`). Bengali matches that category's script-transliteration
  convention (verified against `css/positioning` bn), same as the HTML gap batch.
- Verified live via curl: category page lists new titles, content checks pass
  (justify-content, grid-template-columns, clamp all found), bn translation confirmed.
  Revalidated `sidebar:css` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd 2): html extended with 8 gap-filling lessons

**Done**
- User shared a second roadmap.sh PDF ("HTML"), asked whether it's all covered. Checked
  actual lesson *content* against all 36 migrated HTML lessons (not just tag-name
  mentions) — found `html/blocks` lists tag names like `<b>`, `<sub>`, `<blockquote>`,
  `<abbr>` in flat block/inline-element dumps but never explains any of them
  individually; that counts as not covered. Confirmed NOT gaps (covered elsewhere,
  verified): how the web/HTTP/DNS/domains/browsers (Computer Basics, Hosting &
  Deployment), SEO basics (dedicated SEO category), inline/internal/external CSS
  (verified present in `css/intro`).
- 8 real gaps found — presented to user, picked "add lessons for all 8" over
  AskUserQuestion.
- **8 lessons added** to `html` (sort_order 37-44, en+bn) via
  `scripts/create-html-gap-content.mjs`: html-entities,
  case-insensitivity-and-whitespace, data-attributes, text-formatting-tags (b/strong,
  i/em, sub/sup, pre, del/ins/s), quotation-and-citation-tags (blockquote, q, abbr,
  cite, dfn, address), definition-lists, including-javascript, accessibility-basics.
  Priority Hints (`loading=`/`fetchpriority`) and CSP-for-iframes were judged
  niche/advanced and left out of scope.
- **Matched the old category's terse W3Schools-style tone** (short paragraphs, `<hr>`
  separators, small code examples) rather than this session's newer, more discursive
  style used for brand-new categories — deliberate, since this extends 2026-07-era
  migrated content rather than authoring a new course. Bengali also matches that
  category's transliteration convention (technical terms in Bengali script, e.g.
  ট্যাগ/এলিমেন্ট/সিনট্যাক্স) rather than the Banglish mixed-script style used in newer
  categories.
- Verified live via curl: category page lists new titles, view-source shows real body
  text, bn translation confirmed. Revalidated `sidebar:html` and `search-index` locally.
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79 (cont'd): ui-ux extended with 10 behavior-design lessons

**Done**
- User shared a roadmap.sh "UX Design" PDF, asked whether the site's `ui-ux` category
  covers everything in it. It didn't — the PDF is a behavior-design/growth-design track
  (BJ Fogg's Behavior Model, Nir Eyal's Hook Model, Nudge Theory, persuasion mechanics,
  gamification, Business Model Canvas, SWOT, Five Forces, A/B testing) with zero overlap
  against the site's classical-UX-fundamentals 22 lessons. Asked the user via
  AskUserQuestion how to handle the gap — picked "new lessons inside ui-ux."
- **10 lessons added** to `ui-ux` (sort_order 23-32, en+bn), via
  `scripts/create-ui-ux-behavior-design-content.mjs`: understanding-user-behavior,
  bj-foggs-behavior-model, nir-eyals-hook-model, nudge-theory-and-ethical-persuasion,
  getting-attention-and-building-trust, behavior-change-strategies,
  engagement-and-retention-mechanics, business-model-basics-for-designers,
  competitor-analysis-and-swot, measuring-design-impact-ab-testing. No images this batch
  — text/table/callout only, matching the rest of the category's density.
- **Deliberate ethics framing**: this is the site's closest brush with manipulative/
  dark-pattern territory (persuasion, gamification, habit-forming design), so every
  lesson that touches it draws an explicit line — a dedicated
  nudge-theory-and-ethical-persuasion lesson with a concrete "nudge vs. dark pattern"
  test table, referenced back from the Hook Model and engagement-mechanics lessons.
- Verified live via curl: category page lists new lesson titles, view-source shows real
  body text, bn translation confirmed. Revalidated `sidebar:ui-ux` and `search-index`
  locally (no production hit).
- Not committed, not pushed — same standing rule as everything else this session.

---

## 2026-09-03 — Session 79: Cybersecurity category built (18 lessons, text-only)

**Done**
- **Cybersecurity category built end-to-end** (D-108/O-33) — category row
  (`scripts/create-cybersecurity-category.mjs`, sort_order 24), `nav_items` row under Docs
  (`scripts/add-cybersecurity-nav.mjs`), and all 18 lessons en+bn
  (`scripts/create-cybersecurity-content.mjs`): why-cybersecurity-matters,
  windows-command-line, linux-terminal, threat-landscape, malware-deep-dive,
  phishing-social-engineering, password-managers, two-factor-authentication,
  safe-browsing, browser-privacy-settings, email-security, mobile-device-security,
  wifi-and-vpns, backing-up-data, social-media-privacy, checking-a-breach,
  ransomware-identity-theft-response, cybersecurity-for-freelancers. Slugs for the 11
  ChatGPT-image lessons match `.extra-images/cybersecurity/PROMPTS.md` filenames exactly
  (minus extension) so the follow-up image script can match by slug directly.
- **Wired into every nav surface**: `lib/subject-groups.ts` ("Start Here" group gained
  `cybersecurity`), `lib/nav-megamenu.ts` (Foundations mega-menu group + `ITEM_META`
  entry, `ShieldCheck` icon), `lib/category-icons.tsx` (`cybersecurity: ShieldCheck`).
- **No images yet** — text-only per the user's request ("start building cybersecurity, I
  will create the images later and ask you to add them later"). The two CLI-literacy
  chapters (Windows/Linux) use `code` blocks with real commands instead of images, by
  design (D-108) — nothing to add there later. The other 16 lessons have an
  image-shaped gap: 11 wait on user-generated ChatGPT infographics (prompts already
  written), 4 wait on real screenshots Claude will capture live (password manager, 2FA,
  browser privacy settings, Have I Been Pwned) — same discipline as
  `real-screenshot-lessons-privacy` memory. `cybersecurity-for-freelancers` (closing)
  intentionally gets no image ever.
- **Verified live** via curl against `localhost:3000` (Chrome extension wasn't connected
  this session): category page lists all 18 lesson titles, `why-cybersecurity-matters`
  view-source shows real body text (§3 gate) with correct `<title>`, both CLI lessons'
  code blocks render (`Get-ChildItem`, `ss -tulnp` both found in HTML), sidebar `<a href>`
  present for all 18 `/cybersecurity/*` paths, bn translation confirmed on
  `/bn/cybersecurity/why-cybersecurity-matters`.
- **Local cache revalidated** (see `local-dev-cache-revalidate-needs-tag` memory) —
  `nav`, `categories-list`, `sidebar:cybersecurity`, `search-index` tags busted against
  `localhost:3000` only, nothing sent to production.

**Also done, same session (D-110)**
- User asked Claude to capture the 4 real-screenshot lessons directly rather than wait.
  Chrome extension wasn't connected at first (user on a remote session); reconnected on
  retry. Captured all 4 via `scripts/add-cybersecurity-real-screenshots.mjs`: Bitwarden's
  login screen (password-managers), Authy's live 2FA-code UI (two-factor-authentication),
  a Mozilla Support article on Firefox's privacy panel (browser-privacy-settings —
  `chrome://settings` itself is blocked from browser automation, so this is the closest
  safe substitute), and haveibeenpwned.com searched with HIBP's own official public test
  account `account-exists@hibp-integration-tests.com` (checking-a-breach). One discarded
  attempt worth remembering: `support.google.com` loaded logged into the user's real
  Google account and showed their actual email + a personal security alert — caught
  before saving, source swapped to Mozilla instead. Raw captures at
  `.extra-images/cybersecurity/raw/`. All 4 verified live after a per-doc revalidate.

**Next session — start here**
- Once the user hands back the 11 ChatGPT images (`.extra-images/cybersecurity/`), write
  a follow-up `scripts/add-cybersecurity-infographics.mjs` (same append-image-block
  pattern as `scripts/add-cybersecurity-real-screenshots.mjs`) — strip metadata via the
  `sharp` WebP re-encode, upload to Cloudinary at `docs/img/cybersecurity/<slug>`, append
  as the last block in each matching lesson (en + bn), then revalidate the affected
  `doc:cybersecurity/<slug>` tags locally and verify live before reporting done.
- Not committed to git this session — sits alongside the existing pile of uncommitted
  `/tools` work. No push (standing ISR-quota rule, CLAUDE.md).

---

## 2026-09-02 — Session 78: hero-background attempts (all rejected), sidebar restructure, basics infographics, Canva + Google Workspace lessons, Cybersecurity category planned

**Done**
- **Hero background, attempts 6-10 — all tried, all rejected**, DotGridBackground (attempt
  5) stays shipped. Tried, in order: AeroShards, GhostFibers, CrtWarp, WebThreads,
  Topography — each an original Canvas 2D interpretation of the reactbits.dev reference
  (never copied), each deleted on rejection. Files no longer exist; nothing to clean up.
- **Sidebar restructured into named sections** — "Start Here / Design / Build the web /
  Backend & data / Launch & grow" — matching the homepage subject index. Shared grouping
  extracted to new `lib/subject-groups.ts` (previously a local const duplicated in
  `home-content.tsx`); `components/sidebar-nav.tsx` now renders `SidebarGroup` +
  `SidebarGroupLabel` per section instead of one flat category list, with an ungrouped
  "More" fallback so a category never silently vanishes. Section labels styled
  bold/uppercase/`text-primary` per user follow-up request ("lightlight" → highlight).
- **14 hand-picked infographics added to Computer Basics** (`scripts/
  add-basics-infographics.mjs`) — ChatGPT-generated, user-supplied via
  `.extra-images/basic-computer/`, converted to WebP (strips AI/EXIF metadata as a side
  effect of the `sharp` re-encode — no separate strip step needed) and uploaded to
  Cloudinary at `docs/img/basics/<slug>`, appended as the last block in each matching
  chapter, en+bn. One duplicate "Output Devices" image existed from the user's own
  generation; the fuller version was picked per their choice, the other left unused in
  `.extra-images/`. 6 basics chapters have no matching image and were left alone
  (`generations-of-computers`, `file-and-folder-basics`,
  `command-line-and-terminal-basics`, `git-basics`, `github-basics`,
  `computer-fundamentals`).
- **Malware-types table added to `basics/cybersecurity-basics`**
  (`scripts/add-malware-types-table.mjs`) — 11 common malware types (virus, worm, trojan,
  ransomware, spyware, adware, keylogger, rootkit, botnet, scareware, fileless), en+bn,
  inserted mid-lesson (before the Phishing heading), not appended at the end.
- **`design/canva` lesson added** (last in Graphic Design, sort_order 18) —
  `scripts/create-canva-content.mjs`. 33 blocks/locale: what Canva is, templates, the
  editor, Elements, Magic Studio (AI), Brand Kit, exporting, sharing, a Free-vs-Pro table,
  a Canva-vs-Photoshop-vs-Figma table, freelance-work tie-in. 6 real screenshots captured
  live via claude-in-chrome (user's own logged-in Canva account) — public template
  gallery + a template opened fresh + an empty Brand Kit only, never the user's own
  private project thumbnails from their dashboard. Uploaded to `docs/img/design/canva-*`.
- **`office/google-workspace` lesson added** (last in Office Skills, sort_order 37) —
  `scripts/create-google-workspace-content.mjs`. 26 blocks/locale: Drive, Docs, Sheets,
  Slides, real-time collaboration, offline/autosave, a Workspace-vs-Microsoft-Office
  table, personal-vs-business-tier Workspace. 4 real screenshots: Docs/Sheets/Slides are
  freshly-created blank documents (no personal content); the Drive screenshot is the
  user's real My Drive file list with the **Name column gaussian-blurred via `sharp`**
  before upload (extract region → `.blur(25)` → composite back) — every filename
  unreadable, "Name" header and every other column (Owner, Date, File size) untouched.
  Explicit user instruction, verified live in production HTML.
- **Cybersecurity category planned, build deferred** — user wants a full standalone
  Cybersecurity category (not just the one `basics/cybersecurity-basics` lesson), placed
  in the "Start Here" sidebar group. 18-lesson outline agreed (added, at user's request,
  two CLI-literacy chapters early — Windows Command Line and Linux Terminal basics for
  security, which will use `code` blocks with real commands, not an image or screenshot).
  Image sourcing decided: real screenshots (claude-in-chrome, same pattern as Canva/
  Workspace) for 4 hands-on lessons (password manager, 2FA setup, browser privacy
  settings, Have I Been Pwned), ChatGPT-generated infographics for 11 conceptual lessons
  (user is low on Magnific credit and explicitly doesn't want it used), no image for the
  closing lesson. **`.extra-images/cybersecurity/PROMPTS.md` written** — style guide
  (matches the existing basics-infographic visual template) + one detailed prompt per
  lesson, filenames pre-chosen to match lesson slugs. **Nothing built yet** — user is
  generating the 11 images "tomorrow or on a later date"; this session's job was the plan
  + the prompts file only.

**Findings worth remembering**
- **A local dev-server cache-staleness trap, diagnosed and fixed, not worked around**:
  `getDoc()` (`lib/content.ts`) is `unstable_cache`-tagged `doc:${path}`, same as
  production ISR — a direct Supabase write (no `revalidateTag` call) leaves the local dev
  server serving stale HTML if that route was ever rendered before the write (e.g. via a
  sidebar `<Link>` prefetch during earlier browsing in the same dev session). Fix: POST
  `/api/revalidate` at `http://localhost:3000` with the right `{tag: "doc:<path>",
  path: "/<path>"}` body — **local only**, zero relation to the Vercel ISR-write quota
  (that only counts a *production* regeneration, never a local dev-server cache bust).
  First attempt missed this — passed `path` only, which drives `revalidatePath` but not
  the `unstable_cache` tag, so the fix didn't take until the `tag` field was added too.
  Worth remembering as a standing check any time a direct-DB-write script's result isn't
  showing up locally: it's very likely this, not a script bug.
- Reused the established scripted-insert pattern
  (`scripts/create-hosting-content.mjs`'s block-builder + upsert-on-path shape) for both
  new lessons rather than inventing a new one — same `h()/p()/table()/img()/callout()/
  toc()` helpers, same idempotent upsert-by-path logic.

**Failed / abandoned**
- 5 of this session's 6 hero-background attempts (AeroShards, GhostFibers, CrtWarp,
  WebThreads, Topography) — all rejected on sight, no specific reason given each time.
  User was asked directly what was wrong before continuing further down the 51-link list;
  no answer given, conversation moved on to other work instead. DotGridBackground stays
  the shipped background.

**Next session — start here**
1. **Cybersecurity category build** — once the user hands back the 11 ChatGPT images
   (per `.extra-images/cybersecurity/PROMPTS.md`): create the `cybersecurity` category row,
   an icon in `lib/category-icons.tsx`, add its slug to the `start` group in
   `lib/subject-groups.ts`, write all 18 lessons (en+bn) via a new
   `scripts/create-cybersecurity-content.mjs` following the established block-builder
   pattern, capture the 4 real screenshots (password manager, 2FA setup, browser privacy
   settings, Have I Been Pwned) via claude-in-chrome, upload everything, revalidate
   locally, verify live.
2. Not committed — this session's file changes (sidebar-nav.tsx, home-content.tsx,
   lib/subject-groups.ts, the 3 new content scripts) sit alongside a large pile of
   already-uncommitted, unrelated work from before this session (the `/tools` pages per
   git status) — deliberately left uncommitted rather than bundling unrelated changes
   into one commit. Sort into separate commits before pushing (still blocked regardless
   — standing ISR-quota rule).

---

## 2026-08-18 — Session 77: Scope & Closure Visualizer (new tool, D-100)

**Done**
- Third and final pick from the "what other tools would help" discussion — the closure/hoisting
  half D-97/D-98 didn't cover, matching `JavaScript Scope Hoisting` and `JavaScript Closures`
  directly. Built with nav added in the same turn, both pre-approved up front like D-98.
- Built `/tools/scope-closure` + `/bn/tools/scope-closure` — four presets (block vs function
  scope, hoisting var-vs-let, closures via a counter maker, the classic loop+closure var-vs-let
  gotcha), each hand-matched scope structure to real code, real values captured via a
  `snapshot()` helper called by hand at meaningful points, running for real in a sandboxed
  iframe. Deliberately preset-only, no free-form code — a firmer scoping call than D-98's,
  explained in D-100.
- `lib/scope-closure.ts`, `lib/scope-closure-i18n.ts`, `components/tools/scope-closure-demo.tsx`.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-scope-closure-nav.mjs`, `sort_order` 22/last) — confirmed live.

**Findings worth remembering**
- **Three real bugs found and fixed during verification, none shipped** — full technical
  detail in D-100. In short: (1) a preset variable (`counter`, a closure-holding `const`)
  permanently showed "temporal dead zone" because it was simply never included in any
  `snapshot()` call — a preset-authoring gap, not a mechanism bug. (2) Fixing that immediately
  exposed a real one: `counter` holds a function, and `postMessage`'s structured clone cannot
  carry a function across the iframe boundary at all — crashed the whole trace. Fixed at the
  actual source (sanitise inside the iframe before `postMessage`, not after), not by avoiding
  the symptom. (3) A design flaw in `deriveState`: it only trusted the *latest* snapshot's
  values, so anything captured once but not re-listed in a later snapshot looked like it had
  "reverted" to uninitialised. Fixed by accumulating captured values across every snapshot seen
  so far. **The general lesson across all three**: when a value can permanently look "stuck"
  in a state that used to be correct, check whether the display logic is reading from the
  wrong scope of history (one snapshot vs. all of it) before assuming the underlying data is
  wrong.
- **A real testing obstacle, worked around properly rather than blindly retried**: the shared
  dev server's fast-refresh (the other instance's concurrent edits) kept resetting this tool's
  in-page state mid-verification, badly enough that click-then-screenshot testing repeatedly
  landed on stale UI. Switched to a single atomic `javascript_tool` script per check (click
  preset → click Run → wait → read DOM text, all in one call) instead of multi-step
  click/screenshot sequences — reliably correct even through further remounts. Worth reaching
  for this pattern first, not as a last resort, whenever the shared dev server is visibly under
  heavy concurrent-edit churn.
- Also independently verified the `postMessage`-clone fix's core logic in isolation via a
  standalone Node script (not the browser) before trusting the flaky-at-the-time browser
  re-test — a fast, decisive way to confirm a fix is logically correct when the UI test
  environment itself is the thing that's unreliable, not the code being tested.

---

## 2026-08-18 — Session 76: ISR-write root cause found + fixed (D-99)

**Done**
- Diagnosed Vercel ISR Writes jump (248K→317K, no git pushes) end to end. Two real causes,
  both in code/DB, neither related to git pushes.
- Cause 1: D-21 `pg_net` trigger fires on every `docs`/`doc_translations`/`categories` row
  write, no distinction between bulk content-script writes and real admin edits.
- Cause 2: `getSidebarTree()` was one global `unstable_cache` tagged `'sidebar'` — any single
  doc edit busted the cache for the whole site. Matches O-26's old unexplained "64 writes/19
  reads" finding.
- Fix 1 (DB): trigger now skips when `current_setting('role', true) = 'service_role'`.
  Migration `010` shipped with wrong GUC (`request.jwt.claim.role`, not populated on this
  PostgREST version) — caught via live debug-logging trigger, not assumed. Migration `011` is
  the real fix, **verified live in production twice** via `net._http_response` id-comparison
  (id unchanged across a fresh service-role write = skip firing correctly).
- Fix 2 (code): split `'sidebar'` tag into per-category `sidebar:<slug>` — `lib/content.ts`,
  `app/api/revalidate/route.ts`, `lib/admin/{docs,translation,categories}.ts`,
  `components/admin/docs-list.tsx`. `getSearchIndex` moved to its own `'search-index'` tag
  (stays global, decoupled from sidebar). `tsc --noEmit` clean, local dev verified.
- Also fixed while investigating (unrelated to ISR growth — this Action never once reached
  its push step in 22 runs, contributed zero): `supabase-daily.yml` missing secrets (user
  added via GitHub UI), then Node 20→22 (supabase-js realtime needs native WebSocket).
  Added `vercel.json` `ignoreCommand` so `backup/**`/`.github/**`-only pushes skip the Vercel
  build.
- Full writeup: `docs/DECISIONS.md` D-99.

**Not pushed** — standing rule, everything local-commit only. Migrations 010/011 ARE live on
production Supabase already (DB migrations bypass the git/Vercel push gate — applied directly
via SQL Editor).

**Next session — start here**
- Nothing blocking. If the user lifts the push ban, four local commits are waiting:
  per-category sidebar caching, migration 010, migration 011, backup-Action+vercel.json fix.
- Not independently tested: an authenticated (real admin-panel) write still revalidating
  correctly post-fix — logic implies it does (anything ≠ `service_role` falls through
  unchanged), but no live authenticated-session test was run.

---

## 2026-08-18 — Session 75: Recursion Visualizer (new tool, D-98)

**Done**
- Follow-on from Session 74's "what other tools" discussion — picked Recursion Visualizer as
  the cheapest next build (reuses D-97's call-stack-box + step-player shape) and the natural
  pairing lesson (`Recursion`, Programming Basics — the sync half of "call stack" D-97's
  async-focused tool didn't cover). Built and added to the header nav in the same turn, both
  pre-approved up front — first tool this session where nav wasn't a separate ask.
- Built `/tools/recursion` + `/bn/tools/recursion` — three curated presets (Sum 1..n, Factorial,
  Fibonacci), each pre-wrapped with a small `trace()` helper so real arguments and real return
  values (not just function names) can be captured, plus an "Edit code" escape hatch for the
  same wrapping convention. Auto-plays the moment "Run" completes; Call Stack + Call Log panels,
  stats, Prev/Next/Play/speed step player, `motion/react` animation — same shape as D-97.
- `lib/recursion.ts`, `lib/recursion-i18n.ts`, `components/tools/recursion-demo.tsx`.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-recursion-nav.mjs`, `sort_order` 21/last) — confirmed live via a direct DOM
  query of the Tools dropdown.

**Findings worth remembering**
- **Scoped down honestly instead of attempting a general auto-instrumenter**: real arguments
  and return values (the actual point of recursion) can't be recovered from `Error().stack`
  alone the way D-97 recovers call-stack names — getting them needs the traced function
  explicitly wrapped, and auto-rewriting arbitrary call sites safely would need a real JS
  parser this tool doesn't have. Shipped as presets + an editable-code convention instead of
  either building a parser or silently pretending to auto-trace anything typed in.
- **A real correctness gotcha in the wrapping pattern itself, caught before shipping, not
  after**: a named function expression's own recursive calls resolve to its *own* inner
  unwrapped name, not an outer traced wrapper — so `factorial = trace('f', function
  factorial(n) {... factorial(n-1) ...})` would silently NOT trace the recursive calls. The
  fix baked into all three presets: bind the recursive call to an *outer* `let` variable
  instead (`let factorial; factorial = trace(...)`), so the inner call resolves to the
  already-traced wrapper by the time it's actually invoked. Worth remembering generally: this
  is the standard gotcha whenever wrapping/monkey-patching a function that calls itself by
  name — the self-reference inside a named function expression is fixed at definition time,
  not lookup time.
- **Verified both a linear and a branching recursion case against real arithmetic, not just
  that something rendered**: Sum 1..n at n=5 produced the exact correct unwind end to end;
  Fibonacci at n=5, caught mid-run, showed the real exponential branching call pattern
  (`fib(1)→1, fib(0)→0, fib(2)→1, fib(3)→2, fib(1)→1, fib(0)→0, fib(2)→1, fib(4)→3`) — useful
  on its own as a "this is why naive fibonacci is slow" demonstration, not manufactured for
  the demo.
- **Recognized a now-familiar test-environment pattern immediately rather than chasing a false
  bug**: the shared dev server's fast-refresh (triggered by the other instance's concurrent
  edits) reset this tool's in-page state mid-verification more than once. Diagnosed from the
  pattern already seen this session rather than mis-attributed to the tool's own code, and
  simply re-ran verification rather than "fixing" something that wasn't broken.

---

## 2026-08-18 — Session 74: Call Stack + Event Loop Visualizer (new tool, D-97)

**Done**
- User asked what tools would help teachers and students; told to check actual course content
  before suggesting anything, so pulled every published lesson across all 26 categories straight
  from Supabase (600+ titles) before answering. User's own idea — "a JavaScript stack viewer" —
  matched the roadmap's own Tier-2 entry and three real lessons directly. Built on request.
- Built `/tools/event-loop` + `/bn/tools/event-loop` — runs real user code (or one of 5 curated
  presets) inside a sandboxed iframe with real `setTimeout`/`Promise` scheduling, instruments
  `console.log`/`setTimeout`/`Promise.prototype.then`/`queueMicrotask`, and reads the real call
  stack via `new Error().stack` at each traced moment. Animated (via `motion/react`, already a
  real dependency) colour-coded panels — call stack, Web APIs, microtask queue, console — a
  Prev/Next/Play step player with speed control, and a plain-English narration line per step.
- `lib/event-loop.ts`, `lib/event-loop-i18n.ts`, `components/tools/event-loop-demo.tsx` — full
  build notes, including the one house rule this tool can't literally satisfy (rule 4, "never
  simulate") and the honest resolution, in D-97.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`. First tool this
  session with a real `lessonHref` (`/javascript`) instead of falling back to a category
  listing. Header nav added same session (`scripts/add-event-loop-nav.mjs`, `sort_order`
  20/last) — confirmed live via a direct DOM query of the Tools dropdown on the shared dev server.

**Findings worth remembering**
- **Checking real course content before suggesting tools was worth doing** — not just for this
  request, but as a pattern: the previous "here are some ideas" answer was reasonable but
  untethered from what's actually taught; grounding the same discussion in 600+ real lesson
  titles turned "reasonable guesses" into "here's the exact lesson this fixes" for five separate
  ideas, and confirmed the user's own instinct was already the highest-value gap.
- **Real bug caught during verification, not shipped**: the call stack panel showed garbage
  frame names (`about:srcdoc:112:3()`) instead of a clean empty stack at the final step. Root
  cause: V8 renders anonymous/wrapper frames (this tool's own IIFE, the `<script>` tag's eval
  context) as a bare `at url:line:col` line with no name, and the fallback regex was
  mislabelling that whole string as a function name instead of recognising "this isn't a named
  frame, drop it." Fixed by requiring a genuine `at name (`/`name@url` match and dropping
  anything else — verified live afterward that a simple two-function example now shows a clean
  stack progression matching the actual code.
- **Verified every preset's actual output against the expected textbook answer, not just that
  something rendered**: "Promise vs setTimeout" → `start, end, promise callback, timeout
  callback` (the one ordering this tool most needs to get right). "Chained promises" → `start,
  end, step 1, step 2, step 3`, all three `.then()` calls correctly traced through the
  microtask queue one at a time. "async/await" → correct final ordering too, **but** with a
  real, disclosed limitation: V8's internal `await` optimisation bypasses the patched
  `Promise.prototype.then`, so the microtask-queue box doesn't visually populate during that
  one preset's await — the order shown is still genuinely correct, just less animated for that
  specific case. No false claim made anywhere in the UI; the tool's existing "queue boxes are
  illustrative" note already covers it, and it's recorded here rather than silently shipped.
- Reused `motion` (the already-installed `motion/react` animation library, used elsewhere in
  `components/magic/*`) for every panel transition instead of hand-rolling CSS animations or
  adding a new dependency — matches this session's now-established "check the codebase for a
  real dependency before reaching for a new one" habit (Shiki in D-94, CodeMirror-avoidance in
  the same entry).

**Next session — start here**
1. No pending request from the user as of this entry — nav addition (above) closes out the
   Call Stack + Event Loop Visualizer.

---

## 2026-08-19 — Session 73: New "MongoDB" category — 22 lessons shipped (D-96)

**Done**
- User asked what more courses to build; surveyed the 22 existing categories, proposed several
  gaps (Git & GitHub, TypeScript, Cybersecurity, MongoDB, others). User picked MongoDB. Outline
  approved before writing, per CONTENT-PIPELINE.md §0.
- Shipped **MongoDB**, a 22-lesson category (`scripts/create-mongodb-category.mjs` +
  `scripts/create-mongodb-content.mjs`) — document-database fundamentals through CRUD, schema
  design, indexes, the aggregation pipeline, and Node.js integration (raw driver + Mongoose).
  Joins the "Backend, data & AI" homepage group after SQL. Real MongoDB brand icon
  (`logos:mongodb-icon`). Full lesson list, cross-links, and image list in **D-96**.
- 3 real hand-built Figma diagrams (DB→Collection→Document hierarchy, Embedding vs Referencing
  two-panel comparison with a labeled reference arrow, Aggregation Pipeline 3-stage flow) + 19
  AI-generated isometric illustrations (Magnific `gpt-2`), all uploaded to Cloudinary, one image
  per lesson.
- **Caught and fixed a real bug during verification**: the `code()` block builder used the wrong
  field name (`source` instead of the schema's `code`), which silently broke server-rendering for
  every code block on all 22 lessons — pages looked fine in a browser (client-side fallback) but
  `view-source` briefly failed CLAUDE.md's content-in-HTML gate. Found by `curl`-ing the raw SSR
  HTML during verification rather than trusting a rendered screenshot. One-line fix, re-ran the
  idempotent script, re-verified all 22 paths clean. Full root-cause writeup in D-96 — worth a
  read if a future content script's code blocks come out blank.
- Verified locally: dry-run, real run (×2), local-only cache revalidation (does not touch the
  Vercel ISR-quota constraint — this was `unstable_cache` on the dev process, a different thing),
  category index lists all 22, homepage tile shows, both locales load, raw server HTML confirmed
  clean post-fix.

**Next session — start here**
- Nothing outstanding from this session. MongoDB category is fully shipped and verified.
- The `code()` field-name bug was specific to this one content script (freshly written, not
  copied correctly from `create-basics-content.mjs` as CONTENT-PIPELINE.md §6 instructs) — no
  other content script is known to share it, but if a future script's code blocks ever render
  blank, check the field name first before assuming it's something else.
- Still-open course ideas from the original survey (Git & GitHub, TypeScript, Cybersecurity
  basics, testing/QA, accessibility, Docker, mobile dev, video editing) — not scheduled, just
  logged in case the user wants another one next.

---

## 2026-08-18 — Session 72: Beginner-eye content audit — deferred scope shipped, "do the rest" (D-95)

**Done**
- User: "do the rest" — closed out the beginner-eye audit's deferred scope from D-90/D-92: Career
  Skills, Marketing, HTML/CSS mockups. 8 real Figma mockups, 8 lessons, all EN+BN. Full list,
  per-lesson insertion indices, and two new Figma-automation failure modes in **D-95**.
- `scripts/add-tier2b-images.mjs` — same idempotent insert-and-report pattern as `add-tier2-
  images.mjs`. Dry-run matched, real run succeeded for all 8 (16 en+bn upserts).
- Uploaded all 8 to Cloudinary under `docs/img/career/`, `docs/img/marketing/`, `docs/img/html/`,
  `docs/img/css/` — one-off `scripts/_tmp-upload-tier2b.mjs`, deleted after running.
- **Revalidation deliberately skipped** — the ISR-quota constraint added to `CLAUDE.md` since
  D-92 explicitly lists the revalidate webhook as something to avoid right now. DB writes are
  confirmed; the 8 production pages stay on stale cached HTML until quota clears. Logged as a new
  open item below (O-30), same shape as O-29's nav-item case.

**Next session — start here**
- The beginner-eye audit is now fully shipped end to end (Tier 1 → Tier 2 → this). No further
  planned work from that thread unless a new gap gets found.
- **O-30 (new):** once the ISR quota clears, revalidate these 8 `doc:` tags (see D-95 for the
  exact path list) so production actually shows the new images — local dev already reads them
  live from Supabase with no cache.
- `docs/POST-DEPLOY-TODO.md` still outstanding once the push ban lifts generally — not specific
  to this session's work.

---

## 2026-08-18 — Session 71: Notepad (new tool, D-94)

**Done**
- Built `/tools/notepad` + `/bn/tools/notepad` — a plain-`<textarea>` scratchpad (deliberately
  not a real code editor — no new dependency) with multiple autosaved notes, case/line
  utilities (UPPERCASE/lowercase/Title Case, trim, remove blank lines, sort, dedupe — applied to
  the current selection or the whole note), find & replace, live word/char/line counts, .txt
  import/export, and an optional syntax-highlighted preview that reuses this site's own
  `lib/shiki.ts` highlighter rather than adding a code-editor library just for this one tool.
- `lib/notepad.ts`, `lib/notepad-i18n.ts`, `components/tools/notepad-demo.tsx` — full details in
  D-94. Exported `LANGS` from `lib/shiki.ts` (was private) so the preview's language picker
  reuses the exact list every lesson code block already highlights against.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-notepad-nav.mjs`, `sort_order` 19/last) — confirmed live via a direct DOM query
  of the Tools dropdown on the shared dev server.

**Findings worth remembering**
- **Checked the codebase before assuming the flashier build.** `docs/UI.md` names CodeMirror 6
  as the eventual Try-It-editor stack, but grepping confirmed it was never actually installed —
  the existing Try It blocks use a plain `<textarea>`. Surfaced that as a real scoping question
  (plain textarea + utilities vs. a new CodeMirror dependency) instead of quietly assuming
  either "the docs already planned this" or "just add whatever's fanciest." User picked the
  lighter path. Worth repeating: a name appearing in a planning doc is not the same claim as a
  dependency actually being in `package.json` — check before building on top of either
  assumption.
- **User caught a real, cheap reuse opportunity mid-build that I hadn't reached for yet**:
  pointed out `lib/shiki.ts` is already a real, proven client-side dependency (confirmed by
  reading `components/magic/animated-code.tsx`, a `'use client'` component already calling
  `highlight()` on the homepage). Added an optional Shiki-powered preview panel on top of the
  plain-textarea decision rather than treating "no new dependency" and "no syntax highlighting
  at all" as the same constraint — they weren't. Verified live with a real JS snippet that the
  preview renders genuine Shiki tokens/colours, not a mocked-up look-alike.
- Applied the by-now-familiar "no `Math.random()`/localStorage read during the shared render
  pass" hydration-safety pattern a third time this session's tool run (after D-87's Lorem Ipsum
  fix and D-93's practice-mode question) — deterministic default note, real data loaded in a
  client-only `useEffect`. Worth noting this is now a recognizable house pattern for this
  project's client-only tools, not a one-off fix: **any `/tools` demo state that can only be
  known in the browser (random values, localStorage, `window`) needs this shape.**

**Next session — start here**
1. No pending request from the user as of this entry — nav addition (above) closes out Notepad.

---

## 2026-08-18 — Session 70: Number System Converter (new tool, D-93)

**Done**
- Built `/tools/number-system` + `/bn/tools/number-system` — binary/octal/decimal/hex
  conversion using the two methods actually taught in school (place-value table into decimal,
  repeated division out of decimal), chained through decimal for non-decimal-to-non-decimal
  pairs. Step-by-step Prev/Next walkthrough (not an instant answer), an independently-stateful
  interactive bit-toggle row with a one-way "use this value above" bridge, a practice/quiz mode
  reusing the main converter's own conversion logic, a word-size selector (4/8/16-bit, zero-
  padded), and a copy-steps-as-text button.
- `lib/number-system.ts`, `lib/number-system-i18n.ts`, `components/tools/number-system-demo.tsx`
  — full details in D-93.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-number-system-nav.mjs`, `sort_order` 18/last) — confirmed live via a direct DOM
  query of the Tools dropdown on the shared dev server.

**Findings worth remembering**
- **Mid-build correction, caught by the user, not by me**: shipped the "no lesson exists"
  fallback pointing at `/design`, matching every other lessonless tool's default. Wrong call for
  a number-systems tool — user caught it immediately and asked for Computer Basics instead.
  Fixed to `/basics`/`/bn/basics` (confirmed the real category slug in `docs/URLS.md` rather
  than guessing) in both the i18n CTA string and the component's `Link` href, verified live that
  `/basics` actually resolves. **The actual lesson**: "no matching lesson → fall back to a
  category listing" is the right house rule, but *which* category still needs picking per tool
  by what the tool is actually about, not defaulted to whatever the last few tools happened to
  use — Design was right for CSS/colour tools, not for one about number systems.
- Deliberately did **not** implement the faster 4-bit binary↔hex grouping shortcut some
  textbooks teach later — every conversion in this tool goes through the same two methods
  (place-value table, repeated division), chained through decimal when neither side is decimal,
  so the tool never silently switches technique depending on which base pair is picked. Worth
  remembering as the general principle for any future "how it's taught" tool: one consistent,
  explainable method beats the technically-faster shortcut when the point is showing your work.
- Hit the same `SegmentedControl<T extends string>` constraint as the Shade Scale Generator's
  aspect-label fix (D-85) — `Base`/`WordSize` are numeric unions, so the control needs
  `String(...)`/`Number(...) as Base` conversions at the boundary. Caught by `tsc`, not a
  runtime bug; worth grepping for this shape of fix first next time a segmented control needs a
  non-string value type, rather than rediscovering it from scratch.

**Next session — start here**
1. No pending request from the user as of this entry — nav addition (above) closes out the
   Number System Converter.

---

## 2026-08-18 — Session 69: Beginner-eye content audit — Tier 2 shipped (7 mockups, 10 lessons, D-92)

User: "build tier 2" — continuing the audit from Session 67/D-90.

**Did:** Hand-built 7 real Figma mockups covering the worst-flagged gap (Graphic Design: 0/17 lessons
had any image) plus 2 SEO lessons — business card, poster, flyer, tri-fold brochure, restaurant menu,
a mocked Google SERP result, and a mocked Open Graph share card. Discovered the Graphic Design
"exercise" lessons are unusually thin (heading → hr → assignment table → note, no intro paragraph),
so inserted the image at index 2 (right before the table) instead of Tier 1's index-1 convention.
Wrote `scripts/add-tier2-images.mjs`, dry-ran, ran for real (10 lessons × en+bn = 20 upserts),
revalidated all 10 `doc:` tags, verified live.

**New Figma automation gotcha found** (beyond what D-90 already logged): a rectangle can get stuck
in "Vector edit" mode after a missed fill-click, persisting across reselection — needs Escape ×2 +
a fresh single click to clear. Also: typing "CAFÉ" silently dropped the preceding letter — avoid
accented characters in Figma text objects, use the unaccented spelling instead. Both written into
D-92 so they don't get rediscovered from scratch next time.

**Explicitly deferred** (per D-90's own scope list, not attempted this pass): Career Skills (CV/
LinkedIn mockups), Marketing (landing page/email/social mockups), HTML/CSS forms & navbar/dropdown
states. `docs/POST-DEPLOY-TODO.md` still owed once the push ban lifts.

---

## 2026-08-18 — Session 68: Placeholder Video Generator (new tool, D-91)

**Done**
- Built `/tools/lorem-video` + `/bn/tools/lorem-video` — real videos from lorem.video (primary),
  placeholdervideo.dev and imgsrc.pub, plus one verified archived file (Big Buck Bunny via
  Internet Archive) as a fourth "always works" option. Real automatic fallback chain (the
  `<video>` element's own `onError` walks the four sources in order until one loads). Aspect
  presets incl. vertical (9:16), player attribute toggles, a rough file-size estimate, and a
  matching poster image reused from the Placeholder Image Generator's own `buildSolidUrl()`.
  Four output formats: URL, `<video>`, React, Markdown.
- `lib/lorem-video.ts`, `lib/lorem-video-i18n.ts`, `components/tools/lorem-video-demo.tsx` —
  full details in D-91.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-lorem-video-nav.mjs`, `sort_order` 17/last) — confirmed live via a direct DOM
  query of the Tools dropdown on the shared dev server.

**Findings worth remembering**
- **User asked a real due-diligence question before this got built** — "is this worth building,
  are these even used, are there free APIs." Answered honestly rather than defaulting to yes:
  researched via `WebSearch`/`WebFetch` against the actual candidate services' own docs before
  recommending anything, and gave a genuine "maybe not, here's why" before the user decided to
  proceed anyway with the risk stated plainly. Worth repeating this pattern whenever a build
  request depends on unproven third-party infrastructure — the honest answer sometimes really is
  "this is shakier ground than what you've already got."
- **Caught a second dead-API assumption before it shipped** (first was `placeholder.com` in
  D-89): Google's classic `gtv-videos-bucket` sample videos — the thing everyone assumes is the
  bulletproof fallback for HTML5 video demos — returns `403 Forbidden` on every file now,
  confirmed via direct `curl`. Found and verified a real replacement (Big Buck Bunny mirrored on
  Internet Archive) instead of shipping a broken "reliable" option. **The actual lesson**: "this
  URL has been in tutorials for a decade" is not the same claim as "this URL still works" —
  verify unconditionally trusted infrastructure exactly as hard as anything else, maybe harder,
  since nobody double-checks the thing everyone already assumes is fine.
- **A live-browser verification hit a real environment artifact, not a real bug** — the primary
  video source appeared permanently stuck loading. Diagnosed properly instead of guessing:
  `curl` and a page-context `fetch()` both confirmed the exact URL returns `200`/real
  `video/mp4` in under 2 seconds; the actual cause was `document.hidden === true` — Chrome
  throttles `<video>` element loading in backgrounded/automated tabs specifically, unlike
  `fetch()`/XHR. Verified the fallback logic a different way instead (synthetic `error` event
  dispatch on the live DOM node, confirmed the chain advances correctly through all four
  sources) rather than either declaring the API broken or giving up on verification.
- Minor test-methodology gotcha hit and worked around while doing that synthetic-error testing:
  the `<video key={videoUrl}>` remounts on every source change, so a `document.querySelector`
  reference grabbed before a transition goes stale and silently no-ops on a second
  `dispatchEvent` — had to re-query fresh between steps once diagnosed. Not a bug in shipped
  code, just a note for testing this kind of remounting element again.

**Next session — start here**
1. No pending request from the user as of this entry — nav addition (above) closes out the
   Placeholder Video Generator.

---

## 2026-08-18 — Session 67: Beginner-eye content audit → Tier 1 Figma diagrams shipped (12 lessons, D-90)

User asked me to read through all the old site content as a beginner student and find places where
Figma visuals would help. Then: "build it also add more figma images if possible wherever required."

**Did:** Queried image-block counts across all ~580 lessons — confirmed HTML/CSS/Graphic
Design/Career/Marketing/SEO/WordPress are almost entirely text-only (Graphic Design: 0/17 lessons
with any image). Scoped a 2-tier priority list of where Figma specifically (not any image) is the
right fix, user approved starting with Tier 1. Hand-built 3 diagrams in the real Figma web app via
`claude-in-chrome`: an annotated HTML "page anatomy" diagram (reused across 10 lessons — semantic-
elements + all 9 tag lessons), a devtools-style CSS box model diagram, and a 5-panel CSS position-
values comparison. Wrote `scripts/add-figma-diagrams.mjs` to insert them into the existing lesson
content (index 1, right after the intro paragraph) without touching anything else. Revalidated all
12 `doc:` tags, verified live.

**Hit real friction building the diagrams**: coordinate-based Figma automation broke twice when a
fill-color click missed the input field — the typed hex value fired as tool shortcuts instead
(`C`=Comment, `F`=Frame), corrupting the canvas. Fixed by always clicking empty canvas before
arming the rectangle tool, and adding a 1-second wait before the fill click on the 3rd+ shape in a
batch. Worth remembering for any future Figma-automation work in this repo.

**Next session — Tier 2, still open**: Graphic Design exercise examples (worst gap — 0/17, and
these lessons literally instruct "design a poster" with no example shown), Career Skills (CV/
LinkedIn/portfolio mockups), Marketing (landing page/email/social mockups), SEO (SERP + Open Graph
mockups), HTML/CSS forms & navbar/dropdown states. Full list and reasoning in D-90.

---

## 2026-08-18 — Session 66: Placeholder Image Generator (new tool, D-89)

**Done**
- Built `/tools/lorem-image` + `/bn/tools/lorem-image` — Photo mode against the real Lorem
  Picsum API, Solid/text mode against the real placehold.co API (not the dead `placeholder.com`
  the user actually said — checked, confirmed it's dead, placehold.co is the live successor).
  Aspect-ratio lock, six common-size presets, a real photo browser (live `fetch()` of Picsum's
  `/v2/list`, real photographer credit), grayscale/blur, a responsive srcset generator, and five
  copy formats (URL, `<img>`, CSS, Next.js `<Image>`, Markdown).
- `lib/placeholder.ts`, `lib/placeholder-i18n.ts`, `components/tools/placeholder-demo.tsx` —
  full details in D-89.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-lorem-image-nav.mjs`, `sort_order` 16/last) — confirmed live via a direct DOM
  query of the Tools dropdown on the shared dev server.
- **Same-session rename**: user asked for the two Lorem tools' routes to read as a matched pair
  — `/tools/lorem` → `/tools/lorem-text`, `/tools/placeholder` → `/tools/lorem-image`. Renamed
  both route folders and every reference (slugs, sitemap, `buildAlternates`, docs). Lorem Text's
  nav row was already live at the old URL — fixed in place with a new one-off
  `scripts/fix-lorem-nav-url.mjs` rather than left stale. Lorem Image's nav row (added just
  above) was written with the new URL from the start since the rename happened first.

**Findings worth remembering**
- **First `/tools` demo with a real external dependency.** Every prior tool is fully
  self-contained and offline; this one's entire point is generating URLs to two live services,
  so its preview genuinely depends on `picsum.photos`/`placehold.co` being reachable. Said so
  plainly in the tool's own UI rather than let a slow API read as a bug. Verified both services'
  actual current API surface via `WebFetch` before writing `lib/placeholder.ts`, specifically
  because the user's own phrasing ("placeholder dot com") named a dead API — worth the extra
  verification step whenever a request names a specific third-party API by ear rather than by
  URL, since the name people remember and the URL that's actually still live can diverge.
- No hydration-random risk here despite two randomness-adjacent tools in a row (Lorem Ipsum's
  D-87 bug, this tool's "random photo" source) — the randomness lives server-side at
  picsum.photos when the browser requests a plain `/w/h` URL, never in this component's own
  render output, so the D-87 fix pattern didn't even need reapplying. The "shuffle" button's
  cache-buster counter still starts at a literal `0` and only increments from a client click,
  applying that discipline preemptively rather than needing to find the bug first.

**Next session — start here**
1. No pending request from the user as of this entry — nav addition and the route rename
   (above) close out both Lorem tools.

---

## 2026-08-18 — Session 65: New "UI/UX Design Principles" category — 22 lessons shipped (D-88)

User asked for more course suggestions after Freelancing shipped; picked UI/UX Design Principles from
the list (also suggested: TypeScript, Git & GitHub, Canva, MongoDB, REST APIs, Docker, Video Editing,
Excel — all still open for later). Discussed scope first (5 phases, 22 lessons), confirmed via
AskUserQuestion: slug `ui-ux`, joins the "Design" homepage group, isometric + real Figma images.

**Did:** Checked the existing `design` category first (17 lessons, print/graphic fundamentals) to
keep this course distinct — it covers the digital product design *process* instead (usability,
interaction, research, wireframing/prototyping, systems, accessibility), cross-referencing Figma and
Graphic Design rather than re-teaching either. Generated 6 isometric concept images. Hand-built two
real screens in the Figma web app via `claude-in-chrome` (a low-fi wireframe, and a two-screen
prototype flow) and screenshotted them — same real-artifact approach as the Figma category. Note:
Figma's live drag-to-connect prototype tool was too fragile to drive via coordinate-based automation
(kept landing on an AI quick-action popup instead of the target frame) — worked around it by hand-
drawing an orange connector arrow between the two screens in Design mode instead, which reads fine as
a "these screens link together" image. Wrote and ran `scripts/create-ui-ux-content.mjs` (22 lessons,
en+bn), revalidated `sidebar`, verified live: `/ui-ux` lists all 22 lessons; the wireframing/
prototyping lessons render the real Figma screenshots inline; homepage shows the new card under
DESIGN next to Figma. Journaled as D-88.

**Next session:** nothing pending on this course — it shipped complete in one session (22/22, not
split like Freelancing was). `docs/POST-DEPLOY-TODO.md` still owed once the push ban lifts — now
covers five pending categories (Office Skills, Figma ×2, Freelancing, UI/UX).

---

## 2026-08-18 — Session 64: Lorem Ipsum Generator (new tool, D-87)

**Done**
- Built `/tools/lorem-text` + `/bn/tools/lorem-text` — four text engines (Classic pseudo-Latin, Gibberish
  syllable nonsense, Realistic template-built English prose, Bengali SOV templates), four output
  units (words/sentences/paragraphs/list items), HTML tag wrapping, an exact character-count
  target, and the classic-opener toggle. Requested as a swap-in for a contrast-checker idea the
  user dropped mid-scoping; folded in `docs/TOOLS.md`'s unbuilt "Bengali Lorem Ipsum Generator"
  roadmap idea as the Bengali mode rather than leaving it stranded as a separate tool.
- `lib/lorem.ts`, `lib/lorem-i18n.ts`, `components/tools/lorem-demo.tsx` — full details in D-87.
- Wired into `/tools`/`/bn/tools` index, `app/sitemap.ts`, `docs/TOOLS.md`, and the header nav
  (`scripts/add-lorem-nav.mjs`, `sort_order` 15/last) — confirmed live in the Tools dropdown on
  the shared dev server, both the menu entry and the click-through to `/tools/lorem-text`.

**Findings worth remembering**
- **New hydration-bug shape, first time it's come up**: this is the first `/tools` demo with
  content generated by `Math.random()` rather than derived from user-set state. Generating it
  during the shared render function means the static prerender and the client's first render
  draw different random words — a real hydration mismatch (caught live via the dev overlay:
  `138 words` server vs `165 words` client). Same underlying shape as the documented
  `useState(defaultState)` random-id gotcha (SSR and client each independently run code that
  calls `Math.random()`/`crypto.randomUUID()`), just showing up through a `useMemo` computed
  during render instead of a lazy initial-state factory. **Fix, and the pattern to reuse next
  time random content is needed on a tool page:** start state empty/deterministic, move the
  randomised generation into a client-only `useEffect`, so the first client render matches the
  server's before the effect fills in real content post-mount.
- Char-target trimming is deliberately approximate, not exact — stops once the running total
  crosses the target and trims the last block at a word boundary; verified live (280 ch target
  landed at 393 characters once `<li>` tag overhead was included) and documented as such in the
  tool's own "How this works" copy, not a hidden limitation.

**Next session — start here**
1. No pending request from the user as of this entry — nav addition (above) closes out the
   Lorem Ipsum Generator.

---

## 2026-08-18 — Session 63: "Freelancing & Client Work" course completed — Phase 5-7 shipped (29/29, D-86)

Resumed exactly where Session 61 left off, per the user's own two-session plan.

**Did:** Appended the last 12 lessons (Running the Work × 5, Growing × 4, Mindset × 3) to
`scripts/create-freelancing-content.mjs`, sort_order 18-29, same block-builder pattern as the rest of
the file. Referenced all 4 previously-uploaded-but-unused images (`managing-deadlines`,
`avoiding-burnout`, `freelancer-to-agency`, `reviews-mockup`) — none left over. Dry-ran (confirmed
29/29, no gaps), ran for real (all 58 en+bn upserts succeeded), revalidated `sidebar`, verified live:
`/freelancing` lists all 29 lessons in order; `/freelancing/avoiding-burnout` renders correctly with
working prev/next nav. Journaled as D-86 (updated D-84's header to point here).

**Course is now complete** — full 29-lesson, 7-phase "Freelancing & Client Work" course live at
`/freelancing`, in both English and Bengali.

**Next session:** nothing pending on this course. `docs/POST-DEPLOY-TODO.md` still owed once the push
ban lifts — now covers four pending categories (Office Skills, Figma ×2, Freelancing).

---

## 2026-08-17 — Session 62: Shade Scale Generator (new tool, D-85)

Renumbered from an initial D-84/Session 61 — both collided with the other Claude Code
instance's own concurrent Freelancing-category entry, which independently landed on the same
numbers first (checked via grep before writing, this session's own tracking of the shared
directory this whole session). Nothing of theirs touched or renumbered, only this entry's own
self-references fixed.

Discussed before building, same pattern as Session 60 — flagged the real overlap (Colour &
Contrast Studio already has a tint/shade ramp), proposed what would make a separate tool worth
it (Tailwind-numbered scales, OKLCH vs. HSL vs. naive-RGB comparison, multi-colour, WCAG
badges), locked scope with `AskUserQuestion`. User picked full scope including Tailwind-style
50–950 naming.

**Mid-build, user reversed the naming decision**: "I don't want it to be Tailwind specific."
Asked one clarifying round before touching code — confirmed only the step-*naming* convention
was the objection, not the "Tailwind @theme" *export format* (separate concern), and confirmed
plain 1..N numeric indices over percentage-lightness labels. Reworked `lib/shades.ts` from a
fixed 11-entry Tailwind-keyed scale to a configurable step count (3–15, default 9, plain
indices, even-lightness-spacing curve) — a real type change (`Record<Step,string>` →
`string[]`), not a find-and-replace; updated the component and every export function to match,
then swept every "Tailwind-style 50–950" mention out of the subtitle/metadata/index-card copy
across both locales so the shipped wording matches what actually ships. Verified live that the
Steps slider regenerates every scale correctly at an arbitrary count.

Built `/tools/shades` + `/bn/tools/shades` — see D-85 for the full spec. Needed the *inverse*
of `lib/color.ts`'s existing OKLCH conversion (that file only had sRGB→OKLCH); implemented the
published inverse of the same Ottosson OKLab matrices already cited there, no new/independently
derived coefficients. `tsc --noEmit` clean; full `next build` skipped again for the same
shared-`.next` reason as the last three tools, verified via the already-running :3000 server.

**Nav entry**: not asked yet this round.

---

## 2026-08-17 — Session 61: New "Freelancing & Client Work" category — Phase 1-4 shipped (17/29 lessons, D-84)

User asked for a new course and wanted to discuss the outline before writing — proposed a full
29-lesson, 7-phase plan (Foundations, Getting Set Up, Landing & Scoping, Contracts & Getting
Paid, Running the Work, Growing, Mindset), user confirmed platform weighting (Fiverr/Upwork/
Freelancer.com), corrected my wrong assumption that the audience was Bangladesh-based (it's
India-based), confirmed 29 lessons as the right scope, and explicitly chose to split the work
across two sessions. Shipped Phase 1-4 (17 lessons) tonight; Phase 5-7 (12 lessons) deliberately
left for a follow-up session per the user's own plan, not an oversight — see D-84 for full detail.

**Done**
- New category `freelancing`, sort_order 21, `Handshake` icon (career already uses Briefcase),
  folded into the existing "Launch & grow" homepage group (same pattern as folding Office Skills
  into "Start here" earlier this session) — no new homepage group created.
- 10 AI-generated images: 5 isometric concept illustrations (standard site style) + 5 realistic
  but deliberately generic-branded marketplace/dashboard UI mockups ("Freelance Marketplace,"
  "Payments Dashboard") — the user has no post-login access to real Fiverr/Upwork dashboards to
  screenshot, so these are made-up but non-trademarked, same approach as Office Skills' software
  mockups. Visually spot-checked 2 of 5 mockups before upload — clean, no real logos.
- Payments lesson correctly covers PayPal/Payoneer/Wise/bank transfer for an **India-based**
  audience (PayPal works from India with real restrictions, unlike Bangladesh) plus a plain
  presumptive-taxation (44ADA) and GST-on-exports note — corrected from my initial wrong
  assumption about the audience's country.
- Verified live locally: `/freelancing` category page (17 lessons, Handshake icon), spot-checked
  `getting-paid-internationally` (payments dashboard mockup renders inline), sidebar/homepage
  both updated via the standard `sidebar` tag revalidation.

**Next session — start here**
1. Append Phase 5-7 (12 lessons: Running the Work, Growing, Mindset) to the same
   `lessons.push()` array in `scripts/create-freelancing-content.mjs`, sort_order continuing
   from 18. Re-run the script — same idempotent pattern, safe to run again.
2. `docs/POST-DEPLOY-TODO.md` still owed once push is OK — now covers four pending categories
   (Office Skills, Figma ×2, and Freelancing).

---

## 2026-08-17 — Session 60: Colour Vision Deficiency Simulator (new tool, D-83)

User asked to "discuss" before building this one, so scoped it that way: flagged the overlap
with Colour & Contrast Studio's existing basic swatch-only CVD simulation up front (this is a
different use case — real images/UI, not a duplicate), flagged that the existing simulation
math is a labelled approximation, proposed a more accurate linear-light approach for the new
tool, then locked scope with `AskUserQuestion`. User picked full scope on every axis: all 4
condition types + severity slider, all 3 modes (image upload+grid, palette checker, live UI
sample), both output extras (download image, copy SVG filter).

Built `/tools/colorblind` + `/bn/tools/colorblind` — see D-83 for the full technical spec.
Caught and fixed one real content issue during verification, not a code bug: the default
palette-checker seed colours (bright red/green) turned out to survive deuteranopia simulation
intact — checked the actual distance numbers by hand (>120 units apart) rather than trusting a
screenshot's JPEG-compressed colours, found they differ enough in luminance to stay
"technically distinguishable" even though hue collapses. Swapped to a muted terracotta/sage
pair (verified ~25 units apart, genuinely confusable) so the tool demonstrates finding a real
confusable pair on first load instead of an all-clear that undersells its own point. `tsc
--noEmit` clean; full `next build` skipped again this round for the same shared-`.next`-cache
reason as the last two tools — verified via the already-running :3000 server instead.

**Nav entry** — added on user confirmation same session: `scripts/add-colorblind-nav.mjs`,
"CVD Simulator" last in the Tools dropdown, local nav cache busted safely (tag-only, no paths,
no IndexNow), confirmed via `revalidated:true`.

---

## 2026-08-17 — Session 59: CSS Filter Studio (new tool, D-82)

Same shared-directory session as Session 58 below (Figma expansion), running concurrently in
another Claude Code instance — first real overlap in `docs/DECISIONS.md` this session (both
instances appending near the same anchor point, entries landed non-monotonically by number
but nothing lost or corrupted; append-only doc, unique IDs, so harmless).

Built `/tools/filters` + `/bn/tools/filters` — see D-82 for the full spec. Scoped with
`AskUserQuestion` first (interaction model, filter coverage, extras) — user picked a real
reorderable stack, standard 8 + `drop-shadow()` + a separate `backdrop-filter` stack, and all
four extras. Reused the Box Shadow Generator's exact `@dnd-kit` drag-reorder pattern rather
than reinventing it; one shared `<FilterStack>` component powers both stacks. Sample image is
a self-contained inline SVG data URI — no Cloudinary asset, no network request. Caught and
fixed two real bugs live: a `dnd-kit` `DndContext` hydration mismatch (first page on the site
with two `DndContext`s — needs an explicit stable `id` prop each, `dnd-kit`'s own documented
fix) and a duplicate-id/duplicate-effect bug in the "Vintage" preset's own data (two `sepia()`
ops sharing one id, leftover from hand-editing). `tsc --noEmit` clean.

**Learned the hard way, applied this round:** a `next build` run earlier in this same session
(see Session 57 below) corrupted the shared `.next/dev` cache of the other instance's live
:3000 dev server — running any build or a second `next dev` against the same working
directory shares that cache regardless of port. This time, verification used the
*already-running* :3000 server directly (safe, read-only) instead; a full production build was
deliberately skipped to avoid repeating the incident.

**Nav entry** — added on user confirmation same session: `scripts/add-filters-nav.mjs`,
"Filter Studio" last in the Tools dropdown, local nav cache tag busted safely (tag-only,
no paths, no IndexNow), confirmed via `revalidated:true`.

---

## 2026-08-17 — Session 58: Figma category expanded 9 → 17 lessons (D-81)

User feedback on the just-shipped Figma category (D-78, Session 55): "too small and shallow
compared to other courses... add a few more lessons and also how to make app design and web
design and animations in figma." Added 8 lessons (D-81) — Layout Grids and Guides,
Constraints and Responsive Resizing, Designing a Mobile App Screen, Designing a Website
Layout, Smart Animate and Micro-interactions, Overlays and Interactive Components, Design
Systems and Team Libraries, and a capstone project lesson. Category now 17 lessons, in line
with Graphic Design's scale.

**Done**
- Built two full practical mockups by hand-clicking the real Figma UI (not scripted) — a
  mobile sign-in screen and a desktop landing page — directly answering the "app design and
  web design" ask, plus a Smart Animate before/after two-card setup for the animation ask.
- Captured 6 more real screenshots from the reference file (layout grid, constraints,
  the two mockups, Smart Animate cards, the Assets/Libraries panel) — same real-screenshot
  convention as D-78, no AI mockups.
- All 17 lessons written EN+BN, verified live locally (category page, 2 spot-checked lesson
  pages with images rendering), sidebar count updated via the same `sidebar` tag
  revalidation pattern used all project.

**Findings worth remembering**
- A Figma Frame got stuck locked mid-session, silently rejecting new content (shapes landed
  as top-level siblings instead of nesting). The Layers panel's own lock-icon toggle was
  unreliable via automated clicks; right-click → **Lock/Unlock** in the context menu worked
  reliably instead.
- Double-clicking a layer name to rename it doesn't always reliably enter edit mode — when it
  silently fails, the next typed string gets interpreted as tool-shortcut keystrokes instead
  (typing "Card - Small" fired the Rectangle and Line tools mid-string, leaving stray shapes).
  The Design panel's own name field (top of panel, next to the layer-type icon) proved
  reliable for renaming; the Layers-panel double-click did not, this session.

**Failed / abandoned**
- No live Smart Animate prototype connection attempted this time — two earlier attempts in
  D-78's session both failed (misclicked connector node; one accidentally ran a Boolean
  Union instead of combining variants). Shipped a static before/after setup that teaches the
  real mechanic (Smart Animate matches layers by name) without a working drag connection —
  a deliberate scope cut, not a missing capability. Worth revisiting if a future session
  wants a fully live connected example.

**Next session — start here**
1. `docs/POST-DEPLOY-TODO.md` still owed once push is OK — now covers three pending
   categories (Office Skills, and Figma across both D-78 and D-81).
2. Optional Figma depth not done: a real working prototype click-connection, and a couple
   more real-UI screenshots (Inspect/dev-mode panel, comments) — flagged, not required.

---

## 2026-08-17 — Session 57: CSS Animation Studio (new tool, D-80)

Same session as Session 56 below, continued. Built `/tools/animation` + `/bn/tools/animation`
— see D-80 for the full spec. Scoped with `AskUserQuestion` first (keyframe editor depth,
property groups, extras, output formats) given the size — user picked "full" on every axis.
Biggest tool on the site: multi-layer, real drag-to-position timeline, 5 property groups per
stop, visual cubic-bezier editor, preset library, real Web-Animations-API playback with
scrubbing. Caught one real bug live (easing presets stored as unparseable CSS keywords,
showing the wrong curve while marked selected — see D-80). `tsc --noEmit` clean, full build
clean (both routes `○` static), no secrets in `.next/static/`. Wired into `/tools`/
`/bn/tools`, `app/sitemap.ts`, `docs/TOOLS.md`. **Nav entry not added** — held for user
confirmation this time rather than assumed from the Units precedent.

---

## 2026-08-17 — Session 56: CSS Units Converter (new tool, D-79)

**Active constraint the whole session:** ISR quota still exhausted, no `git push`. A second
Claude Code instance was running in the same working directory (not a separate worktree) for
part of this session, editing content/design files unrelated to this tool — tracked via
repeated `git status` checks before touching any shared file (`lib/tools-index-i18n.ts`,
`app/sitemap.ts`, `docs/TOOLS.md`, `lib/category-icons.tsx`, `components/tools-index.tsx`);
no collision occurred, the other instance's baseline never changed mid-session.

Built `/tools/units` + `/bn/tools/units` — see D-79 for the full spec (4 categories, 30
units total, configurable font-size/viewport/container context, live `ch` measurement, live
preview, full conversion table, 3 output formats, 8 presets). Wired into `/tools` and
`/bn/tools` index cards, `app/sitemap.ts`, `docs/TOOLS.md`'s Built table (Tier 1 roadmap is
now fully shipped). Caught and fixed one real copy bug in the live browser pass (Angle's
preview caption wrongly referenced a "context" section that category doesn't have). Verified
by hand: all four categories' conversion math, both themes, both locales, both build (all
routes static `○`) and `tsc --noEmit` clean, no secrets in `.next/static/`.

**Reused the already-running dev server on :3000 first, hit an "Internal Server Error"**
that turned out to be the other instance's concurrent HMR activity, not a real bug — switched
to an isolated `next dev` on :3001 for the actual verification pass rather than fighting over
the shared one. Worth remembering for any future session sharing a working directory with
another instance: don't debug a dev-server error without first ruling out a concurrent writer.

**Nav entry** — initially skipped (needs the `revalidateTag`/`revalidatePath` webhook,
`CLAUDE.md`'s active ISR-quota constraint says to avoid it), flagged to the user instead of
done or skipped silently. User asked for it anyway on the next message — added via `scripts/add-units-nav.mjs` (direct
insert), "Units Converter" now last in the Tools dropdown. The running dev server still
served a stale cached nav after the insert (tag-cached even in dev) — fixed with one local
`POST /api/revalidate {tag:"nav"}` call, checked first that a tag-only body skips both
`revalidatePath` and the IndexNow ping, so it's a pure local cache bust, not a workaround of
the quota rule. Production header stays stale until quota clears. See D-79/O-29.

**Not pushed** — same standing rule. Local commit only.

---

## 2026-08-17 — Session 55: Office Skills content-quality fixes, new Figma category (9 lessons, real app screenshots)

**Active constraint the whole session (continued from Session 54):** ISR quota still exhausted,
no `git push`. Everything below is Supabase writes, Cloudinary uploads, and local-server cache
revalidation only.

**Done**
- Office Skills (shipped last session) got two rounds of live user-driven quality correction:
  content depth (72 targeted edits, one new sub-topic per lesson × 36 lessons) and image realism
  (isometric icons → labeled realistic dashboard mockups, brand color dropped per explicit
  instruction). Full detail in D-77.
- Shipped a new **Figma** category — 9 lessons (Introduction, Interface Tour, Frames & Presets,
  Shapes/Boolean Ops/Pen Tool, Text & Type Scale, Auto Layout, Components & Variants, Color &
  Effect Styles, Prototyping & Handoff), EN + BN, added to the homepage's existing "Design" group.
  Full detail in D-78 — the short version: this category's images are **real screenshots of the
  actual Figma app** (a genuine connected account + a real reference file built for this course),
  not AI mockups, per explicit user authorization since real screenshots don't cost Magnific
  credits. Two capture tracks were used — `use_figma`'s Plugin-API scripting until it hit Figma
  MCP's Starter-plan rate limit, then `claude-in-chrome` browser automation (user's own explicit
  redirect) for the rest, including UI-chrome shots `use_figma` can't produce (toolbar, layers
  panel, Prototype tab explainer).
- Fixed the Figma brand-logo icon rendering as a blank color swatch — a live dev server doesn't
  pick up a brand-new `unplugin-icons` import without a restart; `rm -rf .next` + restart fixed it
  (same class of gotcha as the homepage subject-grid issue from Session 54).
- Fixed the sidebar not showing the new `/figma` category after the direct-script content write —
  same `revalidateTag`-bypass pattern as Session 54's Python Practice Projects bug; fixed via
  `POST /api/revalidate` with `{"tag":"sidebar"}` (note: singular `tag`/`path`, not `tags`/`paths`
  arrays — the array shape silently no-ops with no error).

**Findings worth remembering**
- Figma's MCP (`use_figma`) has a **Starter-plan daily rate limit** (~200 calls) that can be hit
  mid-task with no warning beforehand — the failing call itself is clean (no partial state left
  behind), but it blocks all further scripted canvas edits until the limit resets or the plan is
  upgraded. Worth checking early in any Figma-heavy session.
- A Figma Section's children can render **invisible at zoom-to-fit** even though their stored
  positions are completely correct — small text (14px) at a ~35-40% canvas zoom compresses to a
  few px and disappears into JPEG/anti-aliasing in a screenshot. Not a data bug; verified via the
  Design panel's real Position fields. Fix: multi-select the actual content and zoom-to-selection
  (`Shift+2`) instead of zooming to fit the whole page/section.
- In Figma's right-panel icon strip, the icons for "Create component," "Combine as variants," and
  boolean operations (Union/Subtract/etc.) sit close together and are easy to misclick — one wrong
  click ran a **Boolean Union** on a (component set + loose component) selection, destroying both
  into one merged vector. `Ctrl+Z` undid it cleanly. The reliable way to add a second variant to an
  existing single-variant set is the "Add variant" `+` button under the set (safely duplicates the
  current variant) — not trying to select-and-combine two independently-made components after the
  fact.

**Failed / abandoned**
- Nothing abandoned. Both real bugs hit (icon-strip misclick, invisible-at-zoom text) were caught
  via screenshot verification before landing in the shipped content, and both have documented fixes
  above.

**Next session — start here**
1. `docs/POST-DEPLOY-TODO.md` — still owed once the user says push is OK.
2. Homepage redesign direction is still unresolved (unchanged from Session 54's note).
3. Figma category could go deeper — real app screenshots of the Inspect/dev-mode panel, comments,
   and an actual working prototype connection (attempted and abandoned this session after two
   failed automated drag attempts — see D-78) were identified as possible but not done.

---

## 2026-08-17 — Session 54: ISR quota exhausted (no push all session), Python Practice Projects page, Clamp Generator tool, 4 new Computer Basics lessons

**Active constraint the whole session:** Vercel free-tier ISR Writes exhausted
(248K/200K), user said don't push until told. Added an active-constraint note to the top of
`CLAUDE.md` and a project memory file so it survives future sessions. Everything below is
Supabase content-DB writes, local Cloudinary uploads, and local-server cache revalidation via
`/api/revalidate` — no `git push`, no Vercel deploy, all session.

**Done**
- Diagnosed the always-failing `supabase-daily.yml` GitHub Action (every run since day one) —
  root cause: `NEXT_PUBLIC_SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` repo secrets were never
  set. Not an ISR issue; the workflow dies before its `git push` step, never caused a write.
- Redesigned the homepage's "Pick a subject" section from a bordered-list-panel scaffold to
  the same `MagicCard` glow/hover-lift card grid every category page already uses — was two
  different visual languages on the same site, that mismatch was the "old school" complaint.
- Wrote `python/practice-projects` — one page, 24 hands-on projects across 4 levels
  (Beginner/Intermediate/GUI/OOP), native `<details>` accordions (zero JS), full teacher-style
  step-by-step explanations per project (not just a one-line note), real Shiki syntax
  highlighting baked in at script-write time. Two real bugs found and fixed live: numbered
  lists silently rendering with no numbers (Tailwind never compiles classes that only exist in
  DB-content-generating scripts — see D-76 for the general lesson), and the sidebar/nav not
  picking up new content because writing straight to Supabase bypasses the `revalidateTag`
  webhook a normal admin-panel publish would call.
- Shipped the CSS Clamp Generator tool (`/tools/clamp`) and 4 new Computer Basics lessons
  (File/Folder, Terminal, Git, GitHub) — see D-76 for full detail on both.
- Wrote `docs/POST-DEPLOY-TODO.md` — GH Action secrets, sidebar/nav cache revalidation still
  owed to the live site once deployed, SEO-for-new-pages checklist, the still-unresolved
  homepage-redesign-direction decision, Vercel usage sanity check.

**Findings worth remembering**
- **DB-stored richtext HTML is invisible to Tailwind's JIT scanner.** Any class that exists
  only inside a content-generating script (not a real `app/`/`components/` source file) never
  gets compiled, silently. Symptom is total: the class does nothing, no error, no warning.
  Fix: inline `style` attributes for anything script-authored, or stick to real block *types*
  (table/callout/heading/image) that render through `block-renderer.tsx`'s own real component
  classes, which do exist in the compiled CSS.
- Local dev/prod server has an in-process data cache (`unstable_cache`, tags like `sidebar`/
  `nav`/`doc:<path>`) that a raw Supabase-writing script never invalidates — hitting
  `POST /api/revalidate` with `{"tag": "..."}` or `{"path": "..."}` against the running local
  server (using `REVALIDATE_SECRET` from `.env.local`) fixes it without a server restart.
- Shiki (the same `shiki` npm package `lib/shiki.ts` uses) can be called directly from a plain
  Node content script — real syntax highlighting doesn't require the `code` block type; bake
  the highlighted HTML into a `richtext` block's string at write time instead. One gotcha:
  calling `process.exit()` right after can crash with a libuv assertion on Windows (Shiki's
  WASM teardown races it) — call the highlighter's own `.dispose()` first instead.

**Failed / abandoned**
- Nothing abandoned this session. One approach corrected mid-stream: the numbered-list/inline-
  code styling in the practice-projects accordions initially used Tailwind arbitrary-variant
  classes (`[&_ol]:list-decimal` etc.) that silently never rendered — caught in the browser
  pass, fixed with inline styles (see Findings above).

**Next session — start here**
1. `docs/POST-DEPLOY-TODO.md` — work this list once the user says push is OK again.
2. Homepage redesign direction is still unresolved from the prior session (Linear/Raycast
   build shipped, then rejected as "designed 10 years ago," horizonx.so given as the real
   reference, conversation cut off before a new direction was chosen) — do not treat the
   current homepage as final; ask before building anything new here.
3. GitHub Actions repo secrets (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) still
   need adding by the user — not blocked on push, can happen anytime.

---

## 2026-08-06 — Session 53: live DX audit (gstack /devex-review) — 2 search bugs fixed, 2 real content bugs found via Try It gap, 1 new component bug found

**Done**
- Ran `/devex-review` (gstack skill) against production — reframed for a learning site with
  no SDK/CLI (dropped the API/CLI/upgrade-path sections of the rubric). Browser-tested via
  gstack's headless `browse` tool: getting-started flow, search, 404 page, mobile, and the
  Try It feature. Screenshots, not guesses.
- Search fixed (`lib/actions.ts`, `components/command-menu.tsx`): `searchDocs()` only ever
  queried `docs`, so `/tools/*` pages were invisible to search (confirmed live: "flexbox" →
  "No lessons found" despite a Flexbox Playground existing) — added a small static tools list
  merged into results. Also added a 250ms debounce; every keystroke was firing its own
  500ms-1s server round-trip with nothing to cancel the previous one.
- Try It Yourself: confirmed via direct query that 0 of 469 published docs had ever used a
  `tryit` block, despite the feature being fully built since Stage 6. Converted 3 of the
  original 15 "needs a decision" candidates from `docs/RESEARCH.md` — `css/dropdowns`,
  `css/navbar`, `html/tag-video` — into real, working, sandboxed Try It blocks. **2 of the 3
  were live bugs, not just missing polish**: dropdowns/navbar's demo HTML had been rendering
  completely unstyled since the original migration (the `<style>` block that made them work
  was correctly stripped as chrome but the "convert to tryit" follow-up never happened), and
  tag-video's embedded preview videos were 404ing against an old Jekyll asset path that never
  existed on this site. Full details in D-75.
- Found and reverted a 4th conversion (`css/icons`): its icon-font `@import` blocks surfaced
  a genuine, separate bug in `components/blocks/try-it.tsx` (external cross-origin fonts load
  successfully but never paint in the sandboxed preview iframe). Reverted to plain code
  blocks rather than ship a broken preview; filed as O-28.

**Findings worth remembering**
- The gstack `/devex-review` skill assumes a developer-facing product (SDK/CLI/API) by
  default — for a learning site, dropped those sections rather than force-fitting scores.
- gstack's own first-run setup wants to install `bun` via a piped curl script and inject a
  routing block into this project's `CLAUDE.md` — declined the auto-install (asked the user
  to install bun themselves instead) and declined the CLAUDE.md routing injection (this
  project's CLAUDE.md is a deliberately hand-maintained governance doc; a generic third-party
  block didn't belong in it).
- The `docs/RESEARCH.md` §1 "15 files need a decision" list is stale relative to today's
  content — most of those 15 lessons have since been rewritten/expanded and now contain
  dozens of tiny syntax snippets rather than one clean demo. Only reliable by actually reading
  each file's current `blocks`, not by trusting the original 2026-07-24 list at face value.
- `docs-master` (the read-only Jekyll source) was essential for recovering the original CSS
  behind 2 of the 3 fixed demos — the extraction script correctly dropped `<style>` blocks as
  chrome, but that meant the demo HTML that depended on them silently broke.

**Failed / abandoned**
- Could not root-cause the `try-it.tsx` external-font bug (O-28) despite: isolated
  static-file harness testing (works), a two-simultaneous-iframe harness (works), checking
  for a CSP header/meta tag (none exists), and testing in both gstack's headless browser and
  real Chrome (`claude-in-chrome` — fails identically in both). Left as an open bug rather
  than guessing at a fix.

**Next session — start here**
1. O-27: decide the approach for the remaining 11 "needs a decision" lessons — likely needs
   the user's call on tiny-snippets-as-many-iframes vs. authoring new synthesized examples.
2. O-28: the try-it.tsx external-font bug needs real devtools access into the sandboxed
   iframe to root-cause (blocked from this session's tools — `sandbox="allow-scripts"` has no
   `allow-same-origin`, so no JS inspection from outside).
3. Everything from this session is committed locally, not pushed — same batch as Sessions
   47-52's pending work.

---

## 2026-08-06 — Session 52: hero copy refresh, Docs-dropdown data/layout bugs, ISR write budget investigation

**Done**
- Hero copy (`lib/i18n.ts`, EN+BN): replaced the hand-enumerated subject list ("HTML, CSS,
  JavaScript, React, PHP, Python, SQL, WordPress, and AI") — stale again, missing Node.js/
  SEO/Marketing/Career/Hosting — with copy describing the site's shape (learn → build →
  deploy → get hired) instead, so it can't rot the next time a category ships. Committed
  `b0bdcb6`.
- Header "Docs" dropdown (`nav_items` table + `components/site-nav.tsx`): found and fixed a
  genuine duplicate WordPress row (19 rows for 18 categories), reordered all 18 children to
  the user's specified sequence, trimmed stray whitespace on 6 labels, normalized PHP's url
  from `/php/introduction` to bare `/php`. Data changes are live now (revalidated the `nav`
  tag directly against production). Also capped the dropdown panel's height
  (`max-h-[min(28rem,calc(100vh-5rem))] overflow-y-auto`) so it no longer runs off-screen on
  short viewports — code change, needs a deploy.
- ISR write budget investigation (D-74, full writeup there): user flagged 133K/200K Vercel
  free-tier ISR Writes used in 30 days. Found and fixed two real on-demand revalidation waste
  bugs in `app/api/revalidate/route.ts` / `lib/admin/docs.ts` — a Bengali-translation edit was
  always re-writing the English page too, and an English-doc edit was always re-writing the
  Bengali page too even when a translation already existed independently. Also consolidated 4
  copies of the same revalidation logic into one shared `revalidateDoc()` helper.

**Findings worth remembering**
- Translation coverage is actually 100% (470 `docs` rows, 470 `doc_translations` bn rows) —
  `lib/i18n.ts`'s "growing number of lessons" copy is stale and should be revisited.
- Nothing in this codebase uses time-based ISR revalidation (`export const revalidate`
  anywhere, or a `revalidate` option on any `unstable_cache` call) — it's 100% on-demand/
  tag-based. The user's first instinct (add `revalidate: 86400`) would not have addressed the
  actual problem.
- The real driver of on-demand writes is `docs/DECISIONS.md`'s D-21 `pg_net` trigger — it
  fires on every `docs`/`doc_translations`/`categories` row write **regardless of source**,
  so the bulk `scripts/create-*-content.mjs` content-creation scripts (which write straight to
  Supabase, no admin panel involved) are just as much a source as manual admin edits. Confirmed
  by reading `scripts/create-hosting-content.mjs`: exactly one `docs` write + one
  `doc_translations` write per lesson, each a separate trigger fire.
- Made a self-caught direction error while writing the fix (had the translation-existence
  condition backwards on the first pass) — corrected before commit, worth re-reading D-74's
  reasoning if touching this logic again.
- Every doc/category page pre-renders at **build time** via `generateStaticParams` with no
  path limiting — ~970 pages regenerated on every deploy, independent of the trigger above.
  Not yet measured against the 133K figure; see O-26.

**Failed / abandoned**
- Tried `npx vercel whoami` to pull real per-route usage data from Vercel directly instead of
  guessing — correctly abandoned when it blocked on an interactive login prompt this
  environment can't complete. Logging into the user's Vercel account without being asked isn't
  something to push through; left as O-26 for the user to check when they have dashboard
  access.

**Next session — start here**
1. O-26: once the user has Vercel dashboard access, check the ISR Writes breakdown by route/
   source to confirm whether the build-time pre-render volume (~970 pages/deploy) is
   significant, before deciding whether to stop pre-rendering every doc at build.
2. Everything from this session (hero copy, Docs dropdown/nav, ISR write fixes) is committed
   locally but **not pushed** — same batch as the pending category icons from Sessions 47-51.

---

## 2026-08-05 — Session 51: Hosting & Deployment category (40 lessons) — closing the gap Career Skills opened

**Done**

- **`hosting` category built and live**, 40 lessons EN+BN, `scripts/create-hosting-content.mjs`.
  Prompted directly by the user naming the recurring post-course question: how do you actually
  make a website live — domains, hosting, DNS, FTP/SSH, email, and "what not." Sharpened by a
  second message asking specifically for free-vs-paid detail and CDN/edge coverage.
- **Image style confirmed via `AskUserQuestion`** before writing, per CONTENT-PIPELINE.md §0 —
  **isometric**, a third deliberate departure from the flat-vector house default (after Career's
  photoreal choice last session). 37 unique isometric diagrams, all generated `gpt-2`/medium/1k,
  all came back at the declared 1024×768 with zero dimension mismatches — first category run
  where every image matched on the first try.
- **10 parts, 40 lessons**, outline agreed before writing: What Actually Happens (3) → Domains (4)
  → DNS (2) → Hosting Types (6) → Cost (3) → Connecting & Deploying (9) → CDN & Edge (3) →
  Security & Email (3) → Running It (5) → Wrap-up (1).
- **Pricing discipline, held for all 40 lessons**: tiers/ratios instead of fixed prices, the
  *shape* of free-tier limits (bandwidth caps, build minutes, sleep-on-idle, no custom domain)
  instead of exact quotas, no "best provider" ranking anywhere — resolves the real tension between
  the site's no-fixed-prices convention and the user's explicit ask for "detailed cheap to
  expensive options." Every price-sensitive block carries an inline `// ⚠️ PRICE-SENSITIVE` code
  comment (never in visible heading/body text — caught and fixed once mid-write, see below) for a
  future yearly refresh pass.
- **Closes a real gap Career Skills opened**: that category's `proof-of-work` lessons tell
  students to deploy live projects with no supporting content on how — `going-live-where-this-
  leaves-you` (the closing lesson) links back to `/career/proof-of-work/` explicitly, and several
  deploy lessons link the other direction.
- **Verified**: dry-run (40 lessons, EN/BN block counts equal for all 40) → 40/40 OK → live EN +
  BN category index (40/40 links each) → spot-checked lesson content in server HTML (lesson 1,
  lesson 40) → image dimensions correct in rendered `<img>` tags (1024×768, `f_auto,q_auto`
  Cloudinary transforms present) → Cloudinary URLs 200.

**Caught mid-write**

- Lesson 7 (`registering-a-domain`) initially leaked an internal instruction directly into a
  user-visible `h(2, ...)` heading string — `"What Registering Actually Costs — ⚠️ price-
  sensitive, read the discipline note..."` — self-caught immediately, moved to a code comment
  above the block instead. Same fix applied to the parallel Bengali heading. Established the
  pattern used for the rest of the file: price-sensitivity is a comment for future editors, never
  copy a reader sees.

**Not done**

- Not pushed. **`hosting` icon is now deploy-gated** alongside the still-waiting `seo`/
  `marketing`/`career` icons from the last two sessions.
- React's one remaining PHP/Python comparison line is still unactioned, six sessions running.

**Next session**

- Push when ready (five icons now queued behind one deploy: nodejs already shipped separately,
  seo/marketing/career/hosting waiting).
- Nothing else queued for this thread.

---

## 2026-08-05 — Session 50: Career Skills category (34 lessons) — interviews and rejection, in depth

**Done**

- **`career` category built and live**, 34 lessons EN+BN, `scripts/create-career-content.mjs`.
  Prompted by the user sharing an NCERT "Employability Skills" Class XI textbook — explicitly
  as inspiration only, explicitly **not** to be followed (no CBSE alignment, no LibreOffice/
  grooming/green-skills content, nothing copied). The actual ask, refined over a short strategy
  discussion first: help students who can't get hired after training, with real coverage of
  tough interview questions and rejection — the two things most career content skips.
- **Title/slug and image style both confirmed via `AskUserQuestion`** before writing, per
  CONTENT-PIPELINE.md §0 — "Career Skills" / `career`, and **photoreal/human-centered** images
  rather than the flat-vector house style every prior category used. Deliberate one-off: this
  category is about people, not systems, and the user was given the choice rather than defaulted
  into visual consistency.
- **34 lessons in 7 sections**, outline agreed before any lesson body was written: Where You
  Stand (4) → Proof of Work (5) → Applying (4) → **The Interview (10)** → **Rejection and
  Resilience (6)** → Other Routes In (2) → Once You Are In (3). The two largest sections are the
  two the user specifically flagged.
- **The flagship lesson**: `when-you-dont-know` — a concrete four-part structure for handling a
  question you genuinely can't answer (admit it → reason from what you know → arrive at a
  partial answer out loud → say how you'd find out), explicitly distinguished from both bluffing
  and freezing.
- **The diagnostic lesson**: `diagnosing-why-you-keep-not-getting-through` — maps rejection
  patterns to the actual failing stage (no replies → CV; screening fails → communication;
  technical fails → fundamentals; live-coding fails → process under pressure; final-round losses
  → often just needs more attempts) so "it's not working" turns into something actionable.
- **English-confidence under pressure named directly** in `communicating-clearly-under-pressure`
  — real, common, not shameful, and technical interviewers weigh reasoning over grammar. The one
  lesson this session where the Bengali version isn't a convenience translation but the actual
  situation for many readers.
- **8 images, photoreal, Indian context, no text overlays** — all 4:3, all came back at the
  declared 1024×768 with no dimension mismatch (the recurring 16:9 issue from the last three runs
  didn't recur, since this run had no 16:9 images).
- **Verified**: dry-run (34 lessons, EN/BN block counts equal) → 34/34 OK → live EN + BN +
  category index + image dimensions + Cloudinary 200s.

**Caught mid-verification**

- Right after the real run, `/career/`'s sidebar payload showed `"docs":[]` — looked like a
  caching bug specific to the new category. Re-fetching a few seconds later showed all 34 docs
  correctly. Explanation: the shared sidebar cache (one query for the whole site tree) needs one
  regeneration cycle after 34 tag-busting webhook calls land; the very first request after a
  large batch insert can still catch the stale value. Not a bug — expected behavior on a
  34-lesson batch, worth remembering next time a large run's index page looks empty right after
  publishing.

**Not done**

- Not pushed. **Four icons are now deploy-gated** — `nodejs` shipped, `seo`/`marketing`/`career`
  are waiting.
- React's one remaining PHP/Python comparison line is still unactioned, five sessions running.

**Next session**

- Push when ready.
- Nothing else queued for this thread. If the user wants to keep going on the "one-stop shop"
  discussion from session 48, quizzes and learning paths are still the two flagged next moves.

---

## 2026-08-05 — Session 49: Digital Marketing category (32 lessons) — paid ads taught as concepts

**Done**

- **`marketing` category built and live**, 32 lessons EN+BN, `scripts/create-marketing-content.mjs`.
  Completes the pair approved in D-70 alongside the SEO category from the previous session.
- **Paid advertising, 8 lessons, concepts only** — the site owner's scoping call and the right
  one. Auction mechanics, CPC/CPM/CPA/CPV, Google campaign *categories*, match types, Meta
  objectives and placements, targeting/retargeting, budgets and bidding, measurement. No
  screenshots, no menu paths, no click-throughs, no pricing. Lessons say outright that platform
  labels drift (Discovery → Demand Gen; Meta's objective renames) and to match the purpose, not
  the name. That is what keeps them true when the interfaces change again.
- **Said plainly what most marketing material soft-pedals**, since the audience cannot yet tell:
  organic social reach has declined and keeps declining; open rates are unreliable now that email
  clients pre-load tracking pixels; retargeting is less precise than older advice assumes;
  platform-reported conversions are systematically generous; the LinkedIn one-line-paragraph
  style is now recognised as parody.
- **5 images, 650 credits** — fewer than the 11 estimated in D-70. The course is conceptual and
  diagrams were only added where one genuinely clarified. Deliberately not padded to hit the
  estimate.
- **`retargeting-1` came back 1344×752 instead of 1024×768** — third run in a row with this exact
  16:9 mismatch. Caught the same way each time, by reading Cloudinary's upload response rather
  than assuming. Worth treating as a standing check, not a coincidence.
- **`node --check` after every 2-lesson batch.** Adopted after the SEO run, where a malformed
  `p(` call and an unescaped apostrophe each hid ~1,500 lines into the file. Zero syntax
  surprises this session as a result.
- **Verified**: dry-run (32 lessons, EN/BN block counts equal) → 32/32 OK → six live URLs incl.
  `/bn/`, corrected dimensions in server HTML, 5 Cloudinary images 200, category index lists all 32.

**Where the site stands now**

16 categories, ~400 English lessons, ~800 pages bilingual. The three added across sessions 47-49
(Node.js, SEO, Digital Marketing) were all new ground rather than migrated content.

**Not done**

- Not pushed. **Three icons are deploy-gated** — `nodejs` shipped in session 47, `seo` and
  `marketing` are waiting. None will appear in the sidebar/home/search until a deploy.
- React's one remaining PHP/Python comparison line, still unactioned across three sessions.

**Next session**

- Push when ready; the icon changes are the only thing blocked on it.
- Nothing else is queued. The "one-stop shop" discussion in session 48 flagged quizzes and
  learning paths as the highest-value next moves if the user wants direction.

---

## 2026-08-05 — Session 48: SEO category (26 lessons) — first non-code subject on the site

**Done**

- **SEO category built and live**, 26 lessons EN+BN, `scripts/create-seo-content.mjs`.
  Scoped with the user first (per CONTENT-PIPELINE.md §0): two categories approved (`seo` now,
  `marketing` next), organic + social, paid ads included in marketing but **conceptually only**
  — their call, and the right one, since auction mechanics outlive dashboards. Flat-vector /
  orange image style, asked not assumed.
- **First non-code category on the site** — no runnable examples or Try-It blocks, because
  there is no code to run. Every earlier category assumed otherwise.
- **Accuracy discipline written into the script's header comment**, deliberately, because this
  subject attracts folklore: no invented statistics, truncation described as pixel-width and
  approximate rather than an exact character count, mechanisms over unpublished algorithm
  specifics, and contested things stated as contested. Core Web Vitals thresholds are quoted
  precisely only because Google publishes them. INP throughout; FID nowhere (replaced 2024).
- **This site used as its own case study** in the Bing/IndexNow lesson — D-12's finding that it
  ran for years with no Search Console property, no sitemap, and a `noindex` on every page, so
  it was invisible for reasons unrelated to content quality. First-hand, verifiable from the
  repo, and a better teaching example than anything invented.
- **9 images** (1,170 credits). Only 6 were written into the content initially; added 3 more
  where a diagram genuinely helped rather than to match the quoted number. `page-speed-1` came
  back 1344×752 not 1024×768 — caught again by reading Cloudinary's response, same class of
  error as the Node.js run.
- **Icon** `streamline-plump-color/file-search` added — same collection as SQL's.
- **Verified**: dry-run (26 lessons, EN/BN block counts equal) → real run 26/26 OK → six live
  URLs incl. `/bn/`, corrected image dimensions in server HTML, all 9 Cloudinary images 200,
  category index lists all 26.

**Caught mid-run**

- A malformed `p(` call (typed `p><p>` instead of `p('<p>`) and an unescaped apostrophe in
  `Google's` both broke the file. `node --check` before every dry-run caught both — worth
  keeping as a habit on these long content scripts, where a syntax error can hide 1,500 lines in.

**Not done**

- The `marketing` category (32 lessons, incl. 8 conceptual paid-ads lessons) is approved and
  outlined but **not built** — that is the next job.
- Not pushed. The SEO icon needs a deploy to appear in the sidebar/home/search, same as Node.js.
- React's one remaining PHP/Python comparison line is still unactioned.

**Next session**

- Build the `marketing` category from the approved outline in D-70.
- Push when the user is ready — two icon changes (nodejs shipped, seo pending) are deploy-gated.

---

## 2026-08-05 — Session 47: new "nodejs" category — 26 lessons, first brand-new category post-migration

**Done**

- **26-lesson Node.js course built from scratch**, EN+BN, per `docs/CONTENT-PIPELINE.md`.
  `nodejs` didn't exist as a category (13 live categories before this run — no PHP/Node overlap
  in the original Jekyll site). Followed the pipeline's §0 gate: proposed the full outline +
  asked image style + asked category slug via `AskUserQuestion` before writing a single lesson
  body. Owner approved the outline as-is, picked flat-vector/orange-accent (matches the Computer
  Basics rebuild), and `nodejs` over `node` as the slug.
- **User's explicit requirement — no cross-language comparisons.** Directly following D-68 (the
  Python PHP-comparison cleanup), this run was written standalone from the start: contrasts, where
  they help, are against *client-side* JavaScript (which the reader already knows from the JS
  course), never against PHP or Python. Nothing to retrofit here, unlike Python.
- **Category infra**: `categories` row (slug `nodejs`, title "Node.js"), a real Iconify brand icon
  (`logos:nodejs-icon`) added to `lib/category-icons.tsx` instead of the generic fallback.
- **9 images** (not 26 — one per major concept: runtime, modules, npm, http request/response,
  event loop, streams, middleware chain, REST methods, database connection), `gpt-2`/medium/1k,
  1,170 credits, cost reported before generating per the pipeline guardrail. Caught two images
  (`http-server-1`, `rest-api-1`) that rendered `1344×752` instead of the assumed `1024×768` by
  reading Cloudinary's actual upload response — fixed before the real write.
- **Verified live**: `--dry-run` → real run (26/26 `OK`) → curl'd EN + BN pages, category index,
  confirmed lesson text and correct image dimensions in server-rendered HTML.

**Not done**

- Not pushed — local commits only, standing rule every session.
- React's one remaining PHP/Python comparison (`scripts/create-react-content.mjs` line 75 + BN
  mirror, flagged back in Session 46) is still unactioned — user hasn't said yes/no on it yet.

**Next session**

- If the user wants a second wave here: testing frameworks, WebSockets/real-time, or auth are the
  natural Node follow-ons flagged in this session's own wrap-up lesson, but nothing was promised —
  don't start these unprompted.
- Ask about the still-open React PHP-comparison line before touching it.

---

## 2026-08-04 — Session 45: mobile doc-page keyboard hints, glassmorphic bottom nav bar, IndexNow

**Done**

- **Prev/Next keyboard hints made visible.** The `←`/`→`/`N`/`P` shortcuts added in an earlier
  session worked but weren't discoverable — added small `kbd` badges to the Previous/Next cards
  matching the `⌘K` badge style already on the search button.
- **Search "Pick a subject" delay fixed.** `CommandMenu`'s `categoriesAction` fetch was gated on
  `open`, so the dialog appeared instantly but the category list visibly popped in a beat later.
  Moved the fetch to run on mount instead — `CommandMenu` lives in the header and is always
  mounted, so the data is normally ready well before Ctrl+K is ever pressed.
- **Fixed glassmorphic bottom nav bar for docs pages on mobile** (user's idea, described in
  detail: thin bar, sidebar + prev + next, liquid-glass effect). `LessonPagination`'s existing
  full-title card row is now `md:`-only; added a fixed `md:hidden` bar below it with three
  segments (sidebar toggle via the existing `useSidebar()` context, prev, next),
  `backdrop-blur-xl` + `bg-background/75` matching the header's own glass recipe,
  `safe-area-inset-bottom` padding for the iOS home indicator, disabled states with no adjacent
  lesson. `lesson-content.tsx`'s `<main>` gained mobile-only bottom padding so the fixed bar
  doesn't cover the last bit of content. The old left-edge floating sidebar tab
  (`mobile-sidebar-trigger.tsx`) now hides itself on lesson pages (the new bar's own sidebar
  button replaces it there) and stays for category-index pages, which have no bottom bar.
- **User follow-up feedback, same feature:** the chapter-position hint ("7/16") the old left-edge
  tab used to show was lost in the move, and the static word "Menu" wasn't useful either — fixed
  both the same way. `getAdjacentDocs` (`lib/content.ts`) now also returns `position` (1-based
  index + total *within the doc's own category*, computed from the same `getSidebarTree()` call
  already being made, no extra query — deliberately not a sitewide count, "7/16" reads as chapter
  position, "245/687" wouldn't). The sidebar segment of the bottom bar now shows that instead of
  "Menu". Also added a thin (2px) reading-progress hairline along the bar's top edge, tracking
  scroll through the lesson's own `<main id="lesson-article">` specifically (there are two nested
  `<main>` elements on a lesson page — `SidebarInset`'s outer shell and the lesson's own — so an
  id is used instead of `document.querySelector('main')`, which would silently grab the wrong
  one) — offered as "anything else worth adding here" per the user's own question.
  - **Verified live**, not just via `npm run build` — launched the dev server, drove Chrome via
    the `claude-in-chrome` MCP tools (`resize_window` had no effect in this environment — the
    actual browser viewport stayed at 1920px regardless of the requested size, confirmed via
    `window.innerWidth`/`outerWidth`; worked around it by force-showing the `md:hidden` bar via a
    direct style override for the screenshot, which exercises the same DOM/React logic real
    mobile widths would). Screenshot confirmed the position badge correctly reads "8/28" on
    `/python/strings` (8th lesson, sort_order 8, of 28) and the progress hairline visibly fills
    as the page scrolls.
- **IndexNow integration** — user asked "is this possible" and explicitly wanted the feasibility
  answer *before* any code. Answered first (Bing/Yandex/Seznam/Naver participate; **Google does
  not** — flagged clearly so expectations matched reality before building), got explicit
  go-ahead, then built:
  - Generated `INDEXNOW_KEY`, added to `.env.local`; verification file is a literal static
    `public/<key>.txt` (not a dynamic route — `app/[category]/route.ts` already owns every
    top-level dynamic segment, a second one would collide).
  - `lib/indexnow.ts`: `submitToIndexNow(urls)` — fire-and-forget-safe (catches, logs, never
    throws), so a ping failure can never break a real page revalidation.
  - Wired into the existing `/api/revalidate` webhook (`app/api/revalidate/route.ts`) — same
    Supabase Database Webhook that already drives `revalidateTag`/`revalidatePath` on every
    `docs`/`doc_translations` publish, edit, or delete now also pings IndexNow with the same
    resolved path(s). No new trigger. Delete needed no special-casing — IndexNow doesn't
    distinguish "changed" from "removed," a ping just says "recrawl this."
  - `scripts/indexnow-submit-all.mjs`: one-time backfill for pages that predate this webhook —
    fetches the live `/sitemap.xml` (already the single source of truth for "every real page")
    and submits every `<loc>` in it, rather than re-deriving the list from Supabase again.
    `--dry-run` first, per the content-script conventions even though this isn't content.
  - Full writeup, including what's verified and what's explicitly deferred: **D-67**.

**Not done**

- `INDEXNOW_KEY` not yet mirrored into Vercel's env vars (**O-24**) — pings silently no-op in
  production until that's done; nothing breaks, they just don't submit yet.
- The backfill script has only been `--dry-run`'d (666 URLs found and printed correctly), not run
  for real — deliberately left for the user, since it's a live third-party API call on behalf of
  the real domain and there's no urgency to do it same-session as the build.
- Not pushed — local commits only, same standing rule as every session.

**Next session — start here**

1. Mirror `INDEXNOW_KEY` (O-24) into Vercel, deploy, then run `node scripts/indexnow-submit-all.mjs`
   for real (drop `--dry-run`) to backfill the ~140 pages that predate the webhook.

---

## 2026-08-04 — Session 46: Python category — PHP comparisons stripped from all 25 affected lessons

**Done**

- User feedback: the Python category leaned heavily on "unlike PHP" / "PHP's equivalent
  of..." framing throughout (a deliberate choice from the original PHP→Python→React build
  order, D-61/D-62), and beginners with no PHP background were getting confused by
  explanations that assumed it. Asked to rewrite wherever required.
- Grepped the whole script first: **156 PHP mentions across 25 of the 28 lessons**
  (`tuples-and-sets`, `iterators-and-generators`, `where-to-go-next` were already clean).
  Went lesson by lesson, EN then its BN mirror, rewriting each one so the Python concept
  is explained on its own terms — not deleted outright, since several carried real
  teaching value (e.g. "== compares value, is compares identity") that just needed to
  stop leaning on PHP as the explanatory anchor. A few sentences were *entirely*
  PHP-framed as their only content (`operators`' opening line, `scope`'s "Reading a
  Global Is Automatic" section, `databases`' SQL-injection warning) and needed a full
  rewrite rather than a phrase swap.
- Two meta_description fields also had PHP comparisons (`dictionaries`) — fixed those
  too, since they're what shows in a search snippet, not just body content.
- Left the **dev-only script header comments** alone (lines 2-37: "PHP done, Python
  here, React next", the D-61 crash note) — never rendered to a student, no reason to
  touch them.
- **Also fixed two small UI issues raised mid-session:**
  - Mobile bottom nav bar's sidebar segment showed "Menu" as static text — user didn't
    like the word and pointed out the chapter-position hint ("7/16") from the old
    left-edge tab had been lost when that logic moved. Fixed both at once: added
    `position` to `getAdjacentDocs()`'s return (`lib/content.ts`, computed within the
    doc's own category from the same `getSidebarTree()` call already being made — no
    extra query), swapped the static label for it in `lesson-pagination.tsx`, and added
    a thin reading-progress hairline along the bar's top edge as an answer to "anything
    else worth adding here" (tracks scroll through the lesson's own `<main
    id="lesson-article">`, not the whole page — `SidebarInset` renders its own `<main>`
    too, so `document.querySelector('main')` would have grabbed the wrong one).
  - `CommandMenu`'s search dialog sat edge-to-edge on mobile with no side margin
    (screenshot showed it flush against both edges). `w-full` → `w-[calc(100%-2rem)]` on
    `Dialog.Content` — one line.
- Verified: `--dry-run` showed all 26 EN/BN block-count pairs unchanged (edits only
  touched text within existing blocks, never added/removed one), ran for real, then
  `curl`'d several live pages scoped to just the `"blocks":[...]` JSON — zero PHP
  mentions left in lesson body content. The one "PHP" string still appearing on every
  Python page is the site's own real PHP course link in the sidebar nav, unrelated and
  correct to leave alone.

**Not done**

- Not pushed — local commits only, same standing rule as every session.

---

## 2026-08-04 — Session 44: Python category deepened — all 28 lessons expanded (EN+BN)

**Done**

- User asked to lengthen the Python lessons with more depth, calling out f-strings and
  string methods by name ("etc" for the rest). Scoped it first via `AskUserQuestion` —
  user picked "all 28 Python lessons" over the smaller options.
- Read every lesson in `scripts/create-python-content.mjs` (all 28, both locales) before
  writing anything, then added **one genuinely new, non-redundant section per lesson** —
  not padding, each addition fills an actual gap: two lessons had their own body missing
  something their own heading/meta-description already promised (`lambda-functions`'
  "map() and filter()" heading never showed `filter()`; `control-flow`'s meta description
  promised the walrus operator, the body never covered it) — both fixed as part of this
  pass, not left as debt.
- `strings` got the most (3 new sections, matching what the user named explicitly):
  f-string format specifiers (`:.2f`, alignment, the `=` debug specifier), multi-line
  triple-quoted strings, and a second methods table (`startswith`/`endswith`, `find`,
  `count`, `isdigit`/`isalpha`, `title`, `zfill`).
- The other 27: Zen of Python, pip sanity check, line continuation, multi-assignment/swap,
  `None`/`False`/`0` distinction, collection type conversion, compound assignment operators,
  `random`, more list methods + safe copying, set `.add()`/`.discard()`, more dict methods,
  comprehension `if/else` (transform) vs. trailing `if` (filter), walrus operator, `for`/
  `while`...`else`, docstrings, `filter()`, `nonlocal`/closures, import aliasing (`as`),
  bare-`except` pitfall, `pathlib` existence check, class vs. instance variables, explicit
  method overriding, `@property`, "a generator only runs once", `strptime()`, `fetchone`/
  `fetchmany`/`fetchall`, and a closing pytest/black/ruff pointer.
- Every EN section mirrored into BN in the same edit pass (same anchors, same code blocks,
  translated prose only, per `CONTENT-PIPELINE.md` §5) — verified before running for real
  by checking `--dry-run` block counts: every EN/BN pair matched exactly, 26 pairs, no
  lesson left with a mirrored-language gap.
- Ran the script for real (idempotent update path — all 28 rows already existed). Verified
  per the pipeline checklist: `curl -sL` against the live site (following the 308 redirect
  the bare path needs) showed the new section headings in server-rendered HTML on both
  `/python/strings/` and `/bn/python/strings/`, and spot-checked three more
  (`control-flow`, `oop-encapsulation`, `where-to-go-next`) — all present.

**Not done**

- No new images generated this run — text-only expansion, so the image-style question from
  `CONTENT-PIPELINE.md` §0 didn't apply.
- Not pushed — local commit only, same standing rule as every session.

**Next session — start here**

1. Nothing blocking from this session. `docs/DECISIONS.md` — Open list is unchanged.

---

**Done**

- Swapped six category icons on user-supplied Iconify links, verifying each collection/slug
  against `node_modules/@iconify/json` before wiring it in (`lib/category-icons.tsx`):
  WordPress → `selfhst/wordpress`, basics → `twemoji/laptop` (site's URL slug
  `laptop-computer` doesn't match the actual icon name — caught before it broke the build),
  design → `fluent-color/design-ideas-48`, programming → `streamline-stickies-color/
  programming-duo`, AI → `streamline-color/artificial-intelligence-spark`, SQL →
  `streamline-plump-color/database`. All six replaced the lucide-react generic fallbacks.
- Built a 3D "orbiting icons" ring around the hero's `AnimatedCode` panel (perspective +
  static X-tilt + the existing flat 2D orbit keyframes riding inside that tilted plane, so
  far-side icons shrink via real browser perspective projection, no JS) — user tried it
  locally and asked to remove it entirely ("doesn't look good"). Fully reverted:
  `components/magic/orbiting-icons.tsx` deleted, `home-content.tsx` back to plain
  `AnimatedCode`, all the orbit CSS pulled from `globals.css`. Net zero diff on `main` for
  this detour, same pattern as the Session 40 Three.js/Text-Animate revert.
- Rewrote the homepage hero copy after a few rounds of brainstorming (idea-generation only
  at each step, nothing written until the user picked one): H1 "Design, code, build your
  future." (was "Learn to build for the web"), and the sub-line now names all 13 live
  categories instead of the original five, which had gone stale as categories shipped
  (`lib/i18n.ts`, EN + BN).
- **Fixed a real content bug**: the `/react/jsx` lesson's "JSX Isn't Quite HTML" table had
  two broken-looking cells (screenshot showed broken-image icons). Root cause was never
  image-specific — `components/blocks/block-renderer.tsx` renders every table cell via
  `dangerouslySetInnerHTML`, and the lesson's own table data literally contained
  `<img src="...">` and `<label for="name">` as cell text, so the browser parsed them as
  real (broken) tags instead of displaying them as text. Fixed both rows (not just the one
  the user flagged — the `<label>` row was equally broken, just blank instead of a visible
  broken-image icon, easy to miss) by HTML-escaping the angle brackets in
  `scripts/create-react-content.mjs` (EN + BN) and re-running the script for real (update
  path, all 25 react lessons re-written idempotently). Verified via curl against a live dev
  server that the escaped text now renders correctly.
- **Fixed O-16** (duplicated lesson-page title, open since Session 27/D-48) — investigated
  properly instead of treating it as CSS-specific: 7 of 10 `create-*` content scripts (plus
  several `translate-*` scripts) bake `" | Learn Computer Academy"` into `metaTitle`
  directly, and the root layout's `title.template` appends the same suffix again on top —
  a site-wide bug, not a one-off. Fixed at the render layer with one shared helper,
  `docMetaTitle()` in `lib/seo.ts`, wired into all three consumers (`[category]/[slug]`,
  `bn/[category]/[slug]`, `about`) — no content rows touched. Verified fixed on the
  originally-flagged `/css/pseudo-elements` and on `/react/jsx` (both locales).
- **Closed O-1** — user confirmed `/about/` isn't needed (main learncomputer.in site already
  has one). This was actually already decided verbally in Session 40 but never reflected in
  the Open table; closed properly this time.
- **Removed the admin SEO verification screen** — user confirmed Google Search Console and
  Bing Webmaster Tools are both already active and verified, just not through this app's
  `/admin/seo` screen (a different verification method). Confirmed the `site_settings` row
  for key `'seo'` was empty (never actually used) before removing: the admin page, its
  component, the sidebar nav entry, the `'seo'` settings-key union member in two files, and
  the `verification` field in the root layout's metadata — which let `generateMetadata`
  there collapse back to a plain `export const metadata` object since nothing dynamic was
  left in it. Full writeup: D-66.
- Verified everything with a clean `rm -rf .next && npm run build`, then `npm run dev` +
  curl spot-checks (titles, `/admin/seo` no longer serving, icon imports resolving).

**Not done**

- Not pushed — local commits only, same standing rule as every session.
- The O-3 Search Console export (top 100 pages) still hasn't actually been pulled — GSC
  being active just means it's now genuinely possible, not that it happened this session.

**Next session — start here**

1. Nothing blocking. If there's a natural next step, it's finally pulling the O-3 Search
   Console export now that the property is confirmed active, or picking one of the
   still-undecided homepage-expansion ideas from Session 42.

---

## 2026-07-30 — Session 42: removed the homepage "Coming soon" section

**Done**

- User confirmed the WordPress category (Session 41) is live and working.
- Homepage had a "Coming soon" marquee listing WordPress and Node.js as upcoming subjects. Since
  WordPress shipped, first pass removed just the WordPress entry — but the user then asked to
  remove the whole section outright rather than keep it around for Node.js alone. Removed the
  section, the `COMING_SOON` data array, the now-dead `IconNodejs`/`Sparkles`/`Marquee` imports in
  `components/home-content.tsx`, and the orphaned `comingSoonEyebrow`/`comingSoonTitle`/
  `comingSoonSub` keys (EN + BN) from `lib/i18n.ts`. Verified with a clean build — no dead-import
  or type errors.
- Separately asked for homepage-expansion ideas (recently-added lessons, FAQ section, a lower CTA
  band, grouping categories into tracks, surfacing the tools, testimonials) — ideas only, nothing
  built yet. Revisit if the user picks one to act on.
- User pushed both this session's change and the prior session's WordPress-category commit
  themselves.

**Not done**

- None of the homepage-expansion ideas were implemented — brainstorm only, no decision made yet on
  which (if any) to build.

---

## 2026-07-30 — Session 41: new "WordPress" category, 26 lessons — custom theme dev, no Gutenberg (D-65)

**Done**

- User confirmed the O-21 fix (previous session) works as expected on the live site after pushing
  it themselves, and reported the hero-text/code-panel loading-delay fixes (also previous session)
  are working. No further action needed on either.
- Built a brand-new category from scratch: **WordPress**, 26 lessons, scoped specifically to
  **custom theme development** — no Gutenberg/block editor, no page builders (Elementor/Divi), built
  around Classic Editor + CPT UI + Secure Custom Fields (SCF, the actively-maintained ACF fork).
  This is the first category on the site that isn't a programming language — a CMS-specific skill.
- Grounded the entire outline in the site owner's own real theme repo
  (`github.com/amartadey/wordpress`) rather than writing a generic tutorial — read their daily-built
  "clean WordPress" GitHub Actions pipeline (Classic Editor + SCF auto-installed on every build,
  confirming the no-Gutenberg policy is a real practice, not just stated preference), their minimal
  `wgh-starter` reference theme, and an older production theme in the same repo for real-world
  patterns (ACF/SCF options pages, a `wp_head` cleanup snippet, a breadcrumb helper, a tel/mailto
  link helper) — all rewritten as original lessons, never copied.
- Outline: 13 foundational lessons (theme anatomy through disabling Gutenberg, including the
  template hierarchy as its own flagship lesson), 4 on CPT UI (custom post types + taxonomies), 5 on
  SCF (field groups through options pages), 4 on finishing a theme (images, escaping, utilities, a
  launch checklist). Approved before writing, per the pipeline's standing rule.
- The user linked the official `developer.wordpress.org` template-hierarchy diagram as a reference
  — declined to hotlink it (copyrighted, and the pipeline requires every image through Cloudinary)
  and generated an original isometric-style equivalent instead, same concept, no copyright issue.
- Image style asked fresh (isometric, per the pipeline's "never assume, never reuse" rule) — 6
  images, 780 credits, slightly above the ~5-per-run precedent from the PHP/Python/React run since
  this category is more diagram-friendly (file structure, decision trees, field relationships) than
  pure syntax lessons.
- Asked about WooCommerce/SEO-plugin scope explicitly; user's answer read as "open to more plugins
  in general, but page builders are the one hard exclusion" rather than a literal green light on
  WooCommerce specifically — kept this run to the 26 core lessons, deferred WooCommerce/SEO-plugin
  coverage to a follow-up run per the direct scoping question's answer.
- New category: slug `wordpress`, sort_order 13, title_bn `ওয়ার্ডপ্রেস` (phonetic, matching the
  PHP/Python/React precedent). Icon added (`~icons/logos/wordpress-icon`, the compact mark).
- Verified: `--dry-run` read and correct, ran for real (52/52 rows written), clean `rm -rf .next &&
  npm run build`, `/wordpress` and `/bn/wordpress` both render with real prose in raw server HTML,
  images resolve via Cloudinary, sidebar shows the new category. Also specifically re-checked O-21
  against this brand-new category — an invalid slug under `/wordpress/` still 404s correctly,
  confirming that fix generalizes to categories created after it shipped.

**Not done**

- Not pushed — local commits only, same standing rule as every content run.
- No browser-based console-error check — no browser tool available this session, same limitation
  as every prior content run.
- WooCommerce theming and SEO-plugin integration lessons — deliberately deferred, not forgotten;
  see D-65 for the reasoning.

**Next session — start here**

1. If the user wants to continue the WordPress category, WooCommerce theming is the natural next
   run (they were asked and chose to defer it, not decline it).
2. SEO discussion is still queued from the previous session, once content work has a natural pause.

---

## 2026-07-30 — Session 40: sidebar/TOC UX fixes, domain cutover confirmed, O-21 fixed (D-64)

**Done**

- Backfilling a journaling gap from the tail end of the animate-ui Sidebar port (sessions
  36–39, not written up as it happened): restored `flex` on the category layout wrapper
  (`app/[category]/layout.tsx` + `bn` twin), which had silently regressed to a non-flex
  `<div>` during the port and broken the right-hand TOC's side-by-side layout — rebuilt the
  TOC while there with fumadocs-style scroll-spy + an animated sliding active indicator
  (`components/toc.tsx`, new). Restored the mobile edge-tab trigger's "N/total" chapter
  badge, dropped during the same port (`components/mobile-sidebar-trigger.tsx`, now takes
  `categories` as a prop shared from the layout instead of fetching its own). Fixed the
  collapsed icon-rail sidebar: clicking a category icon now navigates to that category's
  index page (`components/sidebar-nav.tsx`) instead of silently toggling a hidden sub-list.
  Removed the hero's lessons/subjects/languages stat row and pointed "Start Learning" at
  `/basics/` instead of `/html/` (`components/home-content.tsx`). Built, then fully reverted
  on "I don't like it": a Three.js WebGL hills background and a Text Animate hero-title
  swap — both deleted along with the now-unused `three`/`@types/three` deps, net zero diff
  on `main` for that detour.
- User confirmed: notes migration (`009-notes.sql`) run — **closes O-22**. All local commits
  pushed. Domain cutover to Vercel done, live and serving at docs.learncomputer.in. Told to
  skip `/about` copy (O-1) — main learncomputer.in site already has one, not needed here.
- **Fixed O-21** (the soft-404 status bug parked in Session 35/D-59): re-verified against the
  live deploy first rather than trusting the old write-up — still reproduced (`200` +
  `X-Vercel-Cache: HIT` on an invalid slug). The previously-parked idea, "an edge-cached
  valid-slug check in `proxy.ts`," turned out to need zero new infrastructure:
  `getSidebarTree()` was already the right cached+tagged data (tag `'sidebar'`, busted by
  the `revalidateTag('sidebar')` call every publish/unpublish action already makes).
  `proxy.ts`'s matcher now also covers `/:category/:slug` and `/bn/:category/:slug`; a
  genuinely invalid one gets `NextResponse.rewrite()`d to a path with no matching route, so
  Next's normal (correctly-statused) not-found flow runs instead of the buggy static-fallback
  one. `tools` (the one other real 2-segment route) is excluded by name — never affected,
  Next resolves it as a literal route first. Full writeup: D-64.
- Verified locally (`next build && next start`, `.next` cache cleared first per the
  standing lesson from the PHP session): invalid slug under a real category → `404` (was
  `200`); entirely made-up category → `404` (was `200`, a wider gap than O-21's original
  scope — closed it too, same root cause); same two cases under `/bn/` → `404`; real lesson
  pages both locales, `/tools/*`, category index pages, `/admin` redirect, `/api/revalidate`
  all unchanged. `next build`'s route table (●/○/ƒ markers) identical before and after.
- Checked `app/sitemap.ts` / `app/robots.ts` on the live deploy while here (asked directly):
  both correct, no changes needed — 612 URLs, fully data-driven, includes `php`/`python`,
  correctly excludes unpublished `/about` and `react/syllabus` (O-23).

**Not done**

- The O-21 fix is verified locally only — not yet re-checked against the live Vercel deploy
  post-push (this session didn't push; see below).
- Not pushed — local commits only. Diff is `proxy.ts` (the fix) + `docs/DECISIONS.md` +
  this file.
- O-23 (hard-delete `react/syllabus` via `/admin`) still open — cosmetic only.

**Next session — start here**

1. After this ships, re-check `curl -I` on an invalid slug against docs.learncomputer.in —
   confirm the fix behaves the same on Vercel's actual edge/CDN as it did locally.
2. SEO discussion — explicitly queued next by the user, right after this fix.

---

## 2026-07-30 — Session 38: new Python category, 28 lessons (D-62) — second of 3

**Done**

- Proposed the Python outline immediately (image style and build order already settled from
  the PHP run, D-61) — approved as-is, no changes requested.
- Wrote `scripts/create-python-content.mjs`, applying both PHP lessons directly: used the
  correct `code` field name in the block builder from the first line, and confirmed `python`
  was already in `lib/types.ts`'s `Lang` union / `lib/shiki.ts`'s `LANGS` (added for the
  existing `programming`/`sql` categories) — no site-code fixes needed this run, unlike PHP's.
- Deliberately diverged from PHP's lesson shape where the language itself differs: no
  superglobals/sessions/forms lessons (that's a web framework's job, not core Python's), no
  dedicated Constants lesson (Python has no `const`, just a naming convention) — replaced
  with list comprehensions, iterators/generators, and modules/pip instead.
- Created the `python` category (sort_order 10, after `php`), added its `logos:python` icon.
- `--dry-run` first, then real write — 28/28 lessons succeeded, both locales, sort_order
  1–28 exactly as approved (no drift this time, unlike PHP's D-61 Type Casting incident).
- 5 images again (introduction, modules, OOP intro, iterators/generators, databases) — 650
  credits, same restrained approach as PHP.
- `rm -rf .next` before the verification build this time, per D-61's lesson — clean build,
  zero prerender errors, first attempt. Verified all 28+28 pages 200, view-source shows real
  lesson text (EN + BN), all 5 images resolve at correct 1024×768, category index lists all
  28 lessons, internal cross-links (`/programming/...`, `/sql/...`) all point at real pages.

**Not done**

- No console-error check — no browser tool available this session, only curl-based
  verification of server-rendered HTML (same caveat as PHP, D-61).
- React is next and last of the three — not started yet. Per D-61, it's a rebuild (the 2
  existing stub docs get replaced, not kept alongside new lessons).
- Not pushed — local commits only, same standing rule as every prior session.

---

## 2026-07-30 — Session 39: new React category, 25 lessons, full rebuild (D-63) — closes the 3-language run

**Done**

- Proposed the React outline (25 lessons) immediately — image style and build order already
  settled. User approved as-is.
- Wrote `scripts/create-react-content.mjs` — no scope drift this time either (25 shipped, 25
  approved). `react/introduction`\'s path is reused by lesson 1, so the script\'s normal
  update logic overwrote it in place with no special handling needed.
- **`react/syllabus` (the old Jekyll-era stub) couldn\'t be soft-deleted by the script** —
  `docs_delete_restore_guard` needs a real authenticated admin session
  (`public.is_admin()` reads `auth.uid()`, which is null for a service-role script), the
  same wall a past session hit trying to soft-delete the old Basics monolith (O-20).
  Unpublished it instead (`status: 'draft'`) — not blocked by that trigger, and has the same
  practical effect since public reads already require `status = 'published'`. Logged as
  O-23: hard-delete via `/admin` is still the right final step, just cosmetic (admin's own
  docs list only) since it's already invisible everywhere on the live site.
- Mid-session, also handled two things the user raised outside the content-authoring flow:
  swapped the homepage hero's KineticText animation (which had a real nested-flex-wrap bug —
  reported with a screenshot showing per-letter line wrapping) for a trimmed port of
  magicui's Text Animate ("Blur In by Text"); adopted animate-ui's full Radix Sidebar for
  the doc-browsing sidebar (icon-collapse, keyboard shortcut, cookie-persisted state,
  animated mobile sheet), superseding the edge-tab drawer built earlier this session.
- Also fixed a real deploy gap the user caught via screenshot: PHP code blocks weren't
  syntax-highlighting on the live site because the `lib/shiki.ts`/`lib/types.ts` fix from
  D-61 (adding `php` to the language allowlist) was sitting unpushed locally — user pushed
  it themselves once diagnosed.
- 5 images again (introduction, fetching data, lifting state up, context vs. prop drilling,
  React Router) — 650 credits, same restrained approach as PHP and Python.
- Verified: all 25+25 pages 200, `react/syllabus` confirmed absent from the category index
  and sidebar (serves the site's not-found content instead — wrapped in the already-parked
  O-21 soft-404-status quirk, not a new bug), all 5 images resolve at correct 1024×768,
  internal cross-links to `javascript`/`html`/`css` all point at real pages.

**This closes the 3-language run started this session**: PHP (29 lessons, D-61) → Python
(28 lessons, D-62) → React (25 lessons, rebuild, D-63) — 82 lessons total, 15 images, one
shared isometric style across all three.

**Not done**

- O-23 (hard-delete `react/syllabus`) needs the site owner via `/admin` — cosmetic, not
  blocking.
- No console-error check on any of the three categories — no browser tool available this
  session, only curl-based verification of server-rendered HTML.
- Not pushed — the content/sidebar/hero commits from this session are local only, same
  standing rule as every prior session (the one exception: the user pushed the PHP
  highlighting fix themselves, mid-session, once it was diagnosed).

---

## 2026-07-30 — Session 37: new PHP category, 29 lessons (D-61) — first of 3

**Done**

- User asked for PHP, Python, and React documentation (acknowledging the site can't fully
  track the official docs, and explicitly OK with linking to php.net/docs.python.org/react.dev
  where a full reference beats reproducing one). Read `docs/CONTENT-PIPELINE.md` per their
  instruction, then pulled live category/doc data before proposing anything: `react` exists
  but only has 2 stub docs (Jekyll-era leftovers, one a "syllabus" outline with mostly no real
  content behind its chapter headings); `php`/`python` don't exist yet; `programming` (19
  lessons) already covers language-agnostic fundamentals to build on top of.
- Confirmed scope via 4 questions, then a concrete 28-lesson PHP outline, before writing
  anything — per pipeline §0. User approved as-is, added: link to the existing `sql` category
  wherever PHP's own content touches it (the PDO/MySQL lessons).
- Wrote `scripts/create-php-content.mjs` — ended up **29 lessons** (added "Type Casting" as
  its own lesson, a scope drift from an earlier draft outline, flagged in D-61 rather than
  silently shipped or discarded). Mid-write, user asked to cut images to only where a diagram
  is genuinely needed — shipped **5 images across 29 lessons** (650 credits), not a 2/lesson
  default (~7,000+ credits).
- Created the `php` category (sort_order 9, after `react`), added its `logos:php` icon.
- `--dry-run` first (per the pipeline's own required step), then real write — every lesson
  reported success, both locales.
- **Caught two real bugs via `next build` failing loudly, before anything shipped broken**:
  the `code()` block builder used field name `source` instead of the actual `Block` type's
  `code`, crashing Shiki at build time; and `php` wasn't in `lib/types.ts`'s `Lang` union or
  `lib/shiki.ts`'s `LANGS` allowlist. Fixed both, re-ran the content script (idempotent,
  corrected the already-written rows in place), rebuilt clean.
- Hit a build-cache red herring along the way: after the fix, `next build` failed on the
  *same* page with the *same* error again — turned out to be `.next/cache` serving the
  broken pre-fix `getDoc()` result from the first failed build. `rm -rf .next` before
  rebuilding fixed it; noted in D-61 as a gotcha worth trying first next time this happens.
- Verified: all 29+29 pages 200, view-source shows real lesson text (EN + BN), all 5 images
  resolve to real Cloudinary URLs at their correct 1024×768 dimensions, category index lists
  all 29 lessons, internal cross-links (`/programming/...`, `/sql/...`, `/html/intro/`) all
  point at real existing pages.

**Not done**

- No console-error check — no browser tool available this session, only curl-based
  verification of server-rendered HTML.
- Python and React are next, one at a time per the confirmed build order — not started yet.
- Not pushed — local commits only, same standing rule as every prior session.

---

## 2026-07-30 — Session 36: homepage motion pass + admin Notes tab (D-60)

**Done**

- Vercel Analytics + Speed Insights added (`app/layout.tsx`), Bing verification file added
  (`public/BingSiteAuth.xml`).
- Mobile nav rebuilt: hamburger → right-side drawer (site nav + language + theme, the
  latter two moved up top into a segmented-control card per user feedback), left-edge tab
  → lesson sidebar drawer with a position indicator, replacing a "Browse lessons" bar that
  scrolled out of reach mid-lesson.
- Desktop nav restyled toward shadcnblocks' navbar12 (compact pill links, tidier dropdown
  panels, a divider before language/theme) — mega-menu icons and a full-viewport mobile
  sheet were deliberately not built, out of scope for what was asked.
- Theme toggle got a circular-reveal animation (View Transition API + clip-path), adapted
  from magicui's Animated Theme Toggler onto this project's plain localStorage/classList
  toggle (no next-themes here, see `app/layout.tsx`'s own comment on why).
- Homepage hero: title got magicui's Kinetic Text (per-letter hover weight), and the static
  `style.css` code mockup became `components/magic/animated-code.tsx` — loops CSS → HTML →
  JS → JSX → PHP → Python → SQL forever, typing effect + live Shiki highlighting, adapted
  from animate-ui's animate/code. Hit and fixed a real dark-mode bug here: passing a
  dynamic `defaultColor` to `codeToHtml` broke the site-wide `.dark .shiki` CSS override
  (which expects a `--shiki-dark` var that stops being emitted once dark becomes the
  *default* color) — fixed by matching `lib/shiki.ts`'s convention exactly instead
  (always highlight light, let the existing CSS rule do the theme switch).
- "Pick a subject" cards, category-page lesson lists, and the Resources page cards all got
  `MagicCard`'s cursor-glow (extended with an opt-in `glow` prop for a softer radial fill).
  Dropped the static border + hover box-shadow on all three — they fought the glow visually.
- **Admin Notes tab (D-60)**: new `/admin/notes`, admin-only. Shared across all admin
  accounts (not private per-user), Tiptap rich text (this project has no markdown
  renderer, and Tiptap's already the lesson-content editor), todos are just Tiptap
  task-list checkboxes inside a note (no separate todo table), attachments are multi-file
  and private to the note (not added to the shared Media Library). New table
  `supabase/migrations/009-notes.sql` — **not run yet, see O-22**. New editor component
  (`components/admin/note-editor.tsx`, separate from the lesson-content `RichTextBlockEditor`
  since notes need headings + a task-list button that one deliberately excludes). Added
  `@tiptap/extension-task-list` + `-task-item` (pinned to 3.29.0 to match the installed
  `@tiptap/extension-list` peer version — the latest task-item wanted 3.29.2 and conflicted).

**Not done**

- `supabase/migrations/009-notes.sql` needs running by hand in the Supabase SQL editor
  before `/admin/notes` works at all (O-22) — same manual-migration pattern as 002-008.
- Not pushed — local commits only, same standing rule as every prior session.

---

## 2026-07-29 — Session 35: domain-cutover readiness check, 404 status bug parked (D-59, O-21)

**Done**

- User asked whether `docs.learncomputer.in` (DNS on Cloudflare) could point at Vercel now.
  Tested the live preview directly rather than trusting the roadmap doc: found old
  Jekyll-style URLs (`css/css-boxmodel`, `html/html-intro`, etc.) all soft-404 since
  `url-map.json` was never wired into real redirects — only 4 tools + 1 basics slug exist in
  `next.config.ts`. Also found the two PDFs CLAUDE.md flags as indexed had no redirect either.
- User ran `site:docs.learncomputer.in`, confirmed a few old pages are indexed, but says this
  was accidental — every old HTML page already carried noindex, so nothing was intentionally
  submitted for indexing. **Formally waived** the old-URL-redirect requirement (D-59) — not
  deferred, decided. CLAUDE.md non-negotiables #2 and #7 updated to reflect the waiver.
- Along the way, found and root-caused a real bug: `[category]/[slug]` (+ `/bn` twin) serves
  correct "not found" content for a nonexistent slug, but with **HTTP 200, not 404** —
  reproduced locally (`next build && next start`), so not Vercel-specific. Ruled out our own
  `unstable_cache` layer and a `revalidate` config change as fixes (both tested, neither
  worked, both reverted — clean diff). This is a known Next.js App Router limitation with no
  fix available that doesn't cost a hard project requirement either way. Parked as O-21 —
  low impact today since old/mistyped URLs aren't an indexing concern per D-59; real fix
  belongs with Stage 9 (SEO foundation).
- Separately, user flagged the homepage metadata naming "W3Schools" by name (shouldn't
  promote another company) and using "Free" as a selling point (shouldn't need to). Fixed in
  `app/layout.tsx` (title + description), `lib/i18n.ts` (hero subtitle + stat line, EN + BN),
  and `app/resources/page.tsx` (metadata + on-page copy). Verified via local build.

**Not done**

- The 404-status bug (O-21) is unresolved — parked, not fixed, see D-59/O-21 for why.
- DNS itself not touched — that's the user's own Cloudflare action, not something done from
  here. Reminded them: set the record to DNS-only (grey cloud), not proxied, when pointing at
  Vercel, or Vercel's cert issuance can fail.
- Not pushed — local commits only, same standing rule as every prior session.

---

## 2026-07-29 — Session 34: AI category, 8 more images added on user feedback (D-58)

**Done**

- User reviewed the live AI category and said directly: "I feel you haven't added much
  images, can you add some more please at appropriate places." Identified the 8 of 23
  lessons that had shipped with zero images in D-57 and added exactly one image to each,
  inserted at a point that reinforces that lesson's own central claim (e.g. the chatbot
  security lesson's insecure-vs-secure diagram placed right after its `danger` callout, the
  RAG pipeline diagram placed right after the lesson's own step table) rather than appended
  at the end.
- Lessons covered: `comparing-ai-models`, `ai-coding-assistants`,
  `building-an-ai-chatbot-for-a-website`, `introduction-to-machine-learning-concepts`,
  `llms-and-rag-in-depth`, `ai-across-industries`, `ai-careers-and-freelancing`,
  `ai-security-and-responsible-development`. All 8 verified live in both `/ai/<slug>` and
  `/bn/ai/<slug>` (HTTP 200 + content-grep for each image's Cloudinary public ID).
- Same discipline as every prior image run: `gpt-2`, generic icons only (no real product
  logos even though tools like Copilot/Cursor are named in the prose), every image visually
  verified against the lesson's own claims before upload. Full reasoning and per-lesson
  placement notes in `docs/DECISIONS.md` D-58.

**Not done**

- Not pushed — local commit only, same standing rule as every prior session.

---

## 2026-07-29 — Session 33: new "Artificial Intelligence" category, 23 lessons (D-57)

**Done**

- User supplied their own two prior AI courses (Beginners, 7 modules; Professionals, 10
  modules — curriculum pages + two large teacher guides with real theory/code/demos) and
  asked for them merged into **one** category ("the docs should be one," not two tracks).
  Proposed a merged 23-lesson simple→advanced outline deduplicating the real overlap, plus
  three explicit per-run choices via `AskUserQuestion`: approve outline as-is, keep full
  topic-card depth, and (per the owner's explicit ask to be given concrete image-style
  options rather than deciding unprompted) **bold flat multi-color infographic** — the first
  category whose house style deliberately isn't a single muted accent colour.
- Built and published all 23 lessons, same loop as D-56: Foundations (what AI is, how it
  learns, comparing models) → Everyday AI (productivity, Office) → Prompting (basics,
  advanced) → Creative AI (image gen for everyone, professional image gen, video/audio/
  presentations) → Dev AI (coding assistants, building a chatbot, web dev workflows) →
  Python & ML (Python for AI, LangChain/RAG automation, ML concepts, LLMs/RAG in depth) →
  Applying it (agents, industries, careers) → Safety (ethics/bias, deepfakes/privacy,
  security). EN + BN, every lesson verified live via server-HTML content check + HTTP 200.
- 9 of 23 lessons got an image (selective, same as D-56): AI history timeline, next-token
  prediction, Office AI features, weak-vs-strong prompt, 3 prompting techniques, image prompt
  formula, diffusion process, ReAct loop, deepfake warning signs. All verified accurate on
  first generation, including two with real numbers/percentages that got extra scrutiny.
- **Real editorial calls made against the source, not just extraction**: stripped all pinned
  $/₹ pricing and salary figures (would go stale in months) in favour of durable comparison
  dimensions; restructured the chatbot-building lesson to teach the *secure* server-proxy
  pattern as the primary code example instead of the source's insecure-then-corrected
  structure. Full reasoning in `docs/DECISIONS.md` D-57.
- Added a cross-link from the existing short `basics/artificial-intelligence-basics` lesson
  (inside the Computer Basics rebuild) pointing to this new category as the deep-dive version.
- Added an `ai` category icon (`BrainCircuit`, lucide, generic) to the same
  `CATEGORY_ICONS` map used for `sql` — one entry, covers sidebar/homepage/search/category
  page.

**Not done**

- Same as every prior category-build session: nothing pushed to git yet, all commits local
  only, pending explicit push approval.

---

## 2026-07-29 — Session 32: new "SQL" category, 16 lessons (D-56)

**Done**

- User supplied their own prior SQL student handbook (a custom HTML file, 16 chapters, ~64
  detailed topic cards) and asked for it rebuilt as a new site category, per
  `docs/CONTENT-PIPELINE.md`. Proposed the outline plus three explicit choices via
  `AskUserQuestion` before writing anything (pipeline §0): build all 16 chapters as-is, keep
  full topic-card depth rather than condense, and use selective images (first real use of
  D-54's per-run image-style question) rather than one-per-lesson or none. All three answered
  with the recommended option.
- Created the `sql` category (`title: 'SQL'`, `title_bn: 'এসকিউএল'`, `sort_order: 9`) via a
  service-role script — confirmed empirically this isn't gated the way doc deletion is.
- Built and published all 16 lessons, one at a time, same loop as D-53's Computer Basics run:
  Introduction, Databases & Tables, Data Types & Memory Sizing, DDL, DML, DCL, TCL, Filtering
  (WHERE & Operators), Sorting (ORDER BY), Grouping (GROUP BY & HAVING), Joins, Functions,
  Window Functions, Subqueries, CTEs, Beyond the Basics. EN + BN, every lesson verified live
  via server-HTML content check plus HTTP 200 in both locales.
- 6 of 16 lessons got a Magnific `gpt-2` image (selective, per the owner's choice): the four
  SQL families, SQL data type families, JOIN Venn diagram, window-function ranking table,
  and an index-lookup-vs-full-scan diagram. New house style for this category: teal-green
  `#5fc9a8` accent, not Computer Basics' orange — different look per category is the point of
  D-54. Two images got extra scrutiny beyond the usual visual check, since they were higher
  accuracy-risk than typical (real numbers, region shading): the ranking table's actual digits
  (ROW_NUMBER/RANK/DENSE_RANK) and the JOIN diagram's shaded regions were both checked against
  correct semantics, not just glanced at — both came back correct on the first generation.
- First real use of the `code` block type in a while — confirmed `'sql'` is already a
  supported Shiki language in `lib/shiki.ts`. SQL code blocks are plain `code`, never
  `runnable` — this site's Try-It has no SQL execution engine.
- Full build notes in `docs/DECISIONS.md` D-56.

- Mid-session (right after the 16th lesson shipped), user asked for a SQL icon in the
  sidebar, homepage, and search. One entry in `lib/category-icons.tsx`'s `CATEGORY_ICONS` map
  covers all four surfaces (sidebar-nav.tsx, home-content.tsx, command-menu.tsx,
  category-content.tsx all read from the same map) — added a generic lucide `Database` icon,
  not a brand logo, matching how `programming`/`basics` (also non-brand categories) are
  handled. `tsc --noEmit` clean. Committed.

**Not done**

- The icon change is a **code** change, not content — unlike the SQL lessons (live
  automatically via the Supabase webhook), this needs an actual `git push` + Vercel deploy to
  show up live. Committed locally only; asked the user whether to push.

---

## 2026-07-29 — Session 31: image-style question made per-run (D-54), CSS category reordered

**Done**

- User asked that image style be asked fresh every content run instead of staying fixed to
  the Computer Basics house style. Updated `docs/CONTENT-PIPELINE.md` §0 and §4 accordingly,
  logged as `docs/DECISIONS.md` D-54, and saved a standing memory
  (`lca-image-style-ask-per-run`) so this survives even if the pipeline doc isn't the first
  thing read in a future session.
- User reported the CSS category's sidebar order was wrong (screenshot: Bootstrap and
  "Introduction of CSS" buried in the middle alphabetically, not first). Queried all 35
  `css` docs' `sort_order` via a throwaway script — confirmed they were in raw alphabetical-
  by-slug order, not a teaching order. Reordered into a real learning progression: intro →
  syntax → colors/backgrounds/borders/spacing → box model → typography → content elements
  (links, lists, tables) → display & positioning → layout techniques & selectors
  (inline-block, align, combinators, pseudo-classes/elements, specificity) → real-world
  components (navbar, dropdowns, forms) → units/how-to → Bootstrap and "Color in Design" as
  trailing extras. Verified live via `curl` against `/css/intro` — sidebar now renders in the
  intended order. Throwaway script deleted after running (matches the pattern used all
  through Session 30 — one-off DB scripts are never committed).

- User then asked to check and fix `html` and `javascript` too — both had the same
  alphabetical-by-slug problem. Reordered both: fundamentals → data types/DOM/events →
  closures/this/OOP → error handling/async → modern JS/modules → storage →
  debugging/performance/tooling → jQuery for JavaScript (28 docs); intro → structure/text →
  content elements → forms → misc (iframes/filepaths/responsive) → HTML5/semantic intro →
  individual semantic tags (page-structure tags first, then content, then media tags) for
  HTML (36 docs). Verified live via `curl` on both categories' sidebars.
- **Found while checking order:** every category with a `syllabus`-slugged doc (`html`,
  `javascript`, confirmed also present in `css`) uses it as a category overview/roadmap page
  — content starts with a heading like "HTML - Hyper Text Markup Language". Placed `syllabus`
  **first** in both html and javascript (read the roadmap before the lessons), a placement
  decision made without asking since it's low-stakes and reversible via another reorder.
  **`css/syllabus` was left at its previous position (last)** — not moved to match, because a
  real bug was found there: its `title` column says "Color in Design" even though its content
  is the same generic CSS-overview text as the other syllabus docs. This looks like a
  migration/data mismatch, not a legitimate title choice — **flagged to the user, not fixed**,
  since correcting the title is a content edit outside this session's reordering scope. Also
  noticed `css/syllabus`'s content links to `/css/css-intro`, an old Jekyll-style path that
  doesn't match this site's current URL scheme (`/css/intro`) — likely a stale internal link,
  also flagged and not fixed.

- User approved fixing the `css/syllabus` title/link bug ("fix both of them"). Fixed both EN
  and BN rows: `title`/`meta_title` "Color in Design" → "CSS Syllabus" / "CSS সিলেবাস"
  (matching the html/javascript syllabus naming), and the stale `/css/css-intro` link in the
  body corrected to `/css/intro` per `scripts/url-map.json`. Verified live in both locales.
  Full writeup: `docs/DECISIONS.md` D-55.

**Not done**

- Same-day reorder pass not run for the remaining categories — user only asked about `css`,
  `html`, `javascript` this session. `programming`, `react`, `design`, `photoshop` may have
  the same alphabetical-order issue, unconfirmed either way.
- Old `basics/computer-fundamentals` soft-delete — user said they'd do it themselves via
  `/admin`; not verified done from this session.

---

## Current state — 2026-07-27

**Phase:** Stage 1–7 ✅ (admin panel — every screen built except Testimonials, never asked
for) · **Stage 9 (SEO foundation) 🟨 code-complete, not yet submitted to search engines** ·
Bengali translation of all 8 pre-existing categories COMPLETE.
**Architecture:** Next.js 16 LTS + **Supabase (free tier)** + Vercel, ISR with on-demand

### ⚠️ Blocking next step

Nothing DB-blocking right now. Migrations 004–008 are all confirmed run by the user
(008 confirmed in Session 22 — Box Model Demo now shows correctly under Resources; the
stale-cache gap this exposed is documented there).

**All eight tools are in the header nav** — confirmed live in the admin Menu screen in
Session 28: a top-level "Tools" (টুলস) dropdown holds Box Model, Box Shadow, Gradient,
Flexbox, Grid, Colour & Contrast, Scrollbar, Specificity. The user added these by hand
between sessions; O-13 through O-19a in `docs/DECISIONS.md` are closed.

**All four tools the old Jekyll nav ever advertised now exist** (D-48) — Box Model, Box
Shadow Generator, Gradient Generator, and Scrollbar App. Nothing from the old site is
promised-and-missing anymore. **Eight tools total now**, and with Session 27's Grid
Generator, **one of Tier 1's two roadmap tools is built** — CSS Units Playground is the
other, still unbuilt.

**Computer Basics rebuild content is DONE** (D-53, Session 30). All 16 new lessons are live
in both locales, and the 301 redirect (`/basics/computer-fundamentals` →
`/basics/what-is-a-computer`) is in `next.config.ts`. The old doc's soft-delete was handed
off to the site owner to do themselves via `/admin` (Session 31) after a service-role script
was correctly refused by the `docs_delete_restore_guard` trigger and the Chrome extension
wasn't available — not confirmed done as of this entry, check `/admin` Trash or re-query
`basics/computer-fundamentals`'s `deleted_at` before assuming O-20 is fully closed.

### ⚡ Next action

**Bengali translation effort is done.** Status per category (`doc_translations` rows,
locale `bn`), all verified against the DB:
- `programming` (19/19) — ✅ done.
- `ai` (23/23) — ✅ done. New category, built Session 33 merging the owner's two prior AI
  courses into one — see D-57.
- `sql` (16/16) — ✅ done. New category, built Session 32 from the owner's own prior
  handbook — see D-56.
- `basics` (16/16) — ✅ done. Full rebuild content is complete (D-53/O-20); only the old
  doc's soft-delete is still pending, not a translation gap.
- `html` (36/36) — ✅ done, all verified rendering at `/bn/html/*`.
- `css` (35/35) — ✅ done.
- `javascript` (28/28) — ✅ done.
- `react` (2/2) — ✅ done: introduction, syllabus.
- `design` (17/17) — ✅ done.
- `photoshop` (12/12) — ✅ done (`scripts/translate-photoshop-all.mjs`), verified
  12/12 rows present. Typos in the source prose (OCR-style: "Magniies", "speciied",
  "Deines") were silently corrected in translation rather than replicated — unlike
  code-block content, which stays byte-identical. One source bug preserved verbatim:
  `photoshop/drawing-selection-tools` has an image `alt="Type Tool"` paired with caption
  "Pen Tool" in the English original; the Bengali translation mirrors the same mismatch
  rather than silently fixing it.

**Every one of the 131 pre-existing lessons across all 8 categories now has a Bengali
translation.** No more `/bn/*` pages fall back to the English "not yet translated" banner.

**Category index pages are done too (session 10)** — `/[category]` and `/bn/[category]`
now exist; homepage cards link to them instead of routing around the gap. Their lesson list
renders as a card grid (`sm:grid-cols-2 lg:grid-cols-3`), not the initial single-column
numbered list — user asked for cards to match the homepage subject-picker style, same
session. **Mobile sidebar drawer is also done** (same session) — Stage 5 (public site
build) is feature-complete.

**Stage 6 is now fully code-complete (sessions 11–12).**

ISR half (session 11): `unstable_cache` + tagged `getDoc`/`getSidebarTree`,
`/api/revalidate` webhook route, and a **real SSR bug fixed**: `app/layout.tsx`'s
`headers()` call was forcing the entire site dynamic in production (every route showed
`ƒ`, not `●`/`○`) — fixed, verified via `next build`. Verified against a real production
build that content genuinely revalidates on-demand without a redeploy. **Not yet live**:
the actual Supabase Database Webhook needs the user to create it in their dashboard
(instructions in `docs/DECISIONS.md` D-18 / O-6) — can't be done from this session, no
dashboard credentials. **Known gap**: `generateMetadata`'s `<title>` doesn't pick up the
same invalidation the page body does — see D-18/O-5.

Try It Yourself half (session 12): editable HTML/CSS/JS and React (Sucrase JSX transform +
esm.sh-loaded React, since React 19 dropped UMD builds), sandboxed `<iframe sandbox=
"allow-scripts">`, postMessage error relay — all verified working live, including actual
click interactivity in both modes. **CodeMirror 6, named in `docs/UI.md`, doesn't work in
this stack** — `@uiw/react-codemirror`'s `EditorView` never initializes (React 19
incompatibility, isolated over ~2 hours of bisection), swapped for a plain `<textarea>`,
package uninstalled. Also found and fixed, same investigation: `next/dynamic(fn,
{ssr:false})` never resolves on a `generateStaticParams` route in this Next.js version —
affects any future lazy client widget on a doc page, not just this one. Full writeup:
`docs/DECISIONS.md` D-19.

### Also this session: three site bugs found and fixed (not translation work)
- Shiki code-block theme swapped to Ayu Light / Dracula per user request (`lib/shiki.ts`) —
  dual-theme via CSS vars, dark-mode switch rule already existed in `app/globals.css`.
- Language switcher was broken on the bare `/bn` homepage — `localizedPath()` in
  `lib/i18n.ts` only stripped the `/bn` prefix when followed by a trailing slash, so
  clicking "English" from `/bn` looped back to `/bn`. Fixed the regex, verified both
  directions including the `/` → `/bn` (no double slash) case.
- ⌘K search: confirmed already working (Postgres full-text search). Added a "Pick a
  subject" section (categories with logo icons + lesson counts, shown when the query is
  empty) to `components/command-menu.tsx`, backed by a new `categoriesAction` in
  `lib/actions.ts` — same "link to first lesson" pattern as the homepage subject cards.

Scripts are one-off per batch: `scripts/translate-<category>-<batch>.mjs`, safe to
delete after running (idempotent upsert on `doc_id,locale`). Pattern: pull English
`blocks`/`toc` for a batch of docs, hand-translate prose to West Bengal/Indian Bengali
(see the `bengali-translation-dialect` memory — জল not পানি), keep all code blocks and
HTML tag/attribute syntax byte-identical, translate visible labels inside **richtext**
live-demo blocks (not inside `type: code` blocks), keep anchors/heading IDs identical to
the English version. Verified spot-checks in browser after each major batch.

### Also still open
- Admin panel — see Session 14 below. Every screen built except Testimonials (never asked
  for; Leads was asked for then explicitly dropped, D-36).
- `docs.sort_order` is still file-scan order, not the old site's intended sequence.
- Two GitHub repo secrets (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) still
  need adding in Settings → Secrets and variables → Actions before the daily backup
  workflow (Session 14) can actually run on schedule.

## 2026-07-28 — Session 30: content pipeline written + first real run (D-52, D-53)

**Done**

- Wrote `docs/CONTENT-PIPELINE.md` — the standing runbook for adding lesson content, settled
  with the user: always bilingual, published immediately, images generated in the same run
  via Magnific `gpt-2`, flat-vector brand-orange house style. Registered in CLAUDE.md's
  record table. Saved two memory files (`magnific-image-model`, `lca-content-pipeline`).
- User asked to delete the old `basics` category's single 16-chapter page and rebuild it as
  16 real lessons. Proposed and got approval on the full outline before writing anything
  (pipeline's own §0 rule). Given a stated 30-minute time budget, built **one pilot lesson**
  end-to-end instead of rushing all 16 — `basics/what-is-a-computer`, EN + BN, one Magnific
  image, published, fully verified live on the Vercel deployment.
- Found and fixed two real bugs in the pipeline doc itself before they could repeat across
  15 more lessons: `docs.path` has no unique DB constraint (`.upsert(...,{onConflict:'path'})`
  fails — switched to select-then-insert/update), and Bengali heading anchors must be passed
  explicitly rather than derived from Bengali text (added an `anchor` override param to the
  `h()` block builder) — verified live by clicking a BN TOC link and confirming the URL
  fragment matches the English anchor.
- **Lesson 2, `basics/generations-of-computers`, built the same way** — EN + BN, one Magnific
  image. Caught a real accuracy problem before it shipped: the first generated image invented
  its own date ranges ("1970s–1990s" for microprocessors, "2000s–Present" for AI) that
  directly contradicted the lesson's own callout explaining generation boundaries are
  approximate and generation 5 has no fixed start — image generation can introduce factual
  claims the prompt never asked for, not just get details visually wrong. Regenerated with an
  explicit "no dates" instruction instead of shipping the mismatch.
- Also fixed a real, now-visible sidebar bug: the old doc and lesson 1 shared `sort_order: 1`,
  so the old doc sorted itself between lesson 1 and lesson 2 instead of staying at the bottom.
  Bumped the old doc to `sort_order: 99` — confirmed live that lessons now sort correctly
  ahead of it as each one is added.
- **Lesson 3, `basics/computer-hardware`** — motherboard, CPU, RAM vs. storage (tackled as
  the classic beginner mix-up head-on rather than two disconnected sections), power supply,
  one labelled diagram of a case interior. Image was clean and accurate on the first try —
  no repeat of lesson 2's invented-facts problem. EN + BN, published, verified live.
- **Lessons 4–16 (rest of the outline), built in one continuous run** after the user said
  "Build all the next lessons," superseding the earlier one-at-a-time pacing for this run:
  `input-devices`, `output-devices`, `computer-memory`, `storage-devices`, `number-systems`,
  `computer-software`, `operating-systems`, `computer-networking`, `internet-basics`,
  `cybersecurity-basics`, `computer-applications`, `quantum-computing-intro`,
  `artificial-intelligence-basics` — all EN + BN, all with one Magnific `gpt-2` image each,
  all published and verified live (server HTML content-check + HTTP 200, both locales, every
  lesson). All 13 images came back clean on the first generation — no repeats of lesson 2's
  invented-facts problem or the dimension-mismatch bug.
- Added the O-20 redirect: `/basics/computer-fundamentals` → `/basics/what-is-a-computer` in
  `next.config.ts`. Does not require admin auth, safe to ship even before the old doc is
  deleted.
- Full build notes in `docs/DECISIONS.md` D-53.

**Not done**

- **Soft-deleting the old `basics/computer-fundamentals` doc** — the one remaining piece of
  O-20. A service-role script was correctly refused by the `docs_delete_restore_guard` DB
  trigger ("Only an admin can delete or restore a lesson"), which requires the authenticated
  admin session `lib/admin/docs.ts`'s `deleteDoc` runs under. The Chrome browser extension
  wasn't connected this session, so the `/admin` UI path couldn't be used either. Next
  session: open `/admin`, find `basics/computer-fundamentals` in the docs list, delete it
  (soft delete, reversible via Trash) — that's the entire remaining task.
- Not deployed via a manual step — these go live automatically through the existing Supabase
  Database Webhook + ISR, no local build/push needed for content changes. The *pipeline doc
  and scripts themselves* are still local commits only, pending push authorization same as
  every other code change this project makes.

## 2026-07-28 — Session 29: real wordmark logo, light/dark, admin-replaceable (D-52)

**Done**

- User supplied two new logo files from outside the repo (source design folder) — black-text
  (light mode) and white-text (dark mode) wordmarks, text baked into the artwork rather than
  a separate icon+text lockup. Uploaded both to Cloudinary via new `scripts/upload-logo.mjs`
  (`docs/img/site/logo-light` / `logo-dark`, `overwrite: true`).
- Replaced the header's old icon-only PNG + separate `<span>` text with the two full
  wordmark images, swapped via Tailwind `dark:` classes (not the header's own `dark` React
  state, which would flash the wrong logo for one frame — the CSS class is already correct
  before first paint).
- Added a `'branding'` settings key (no migration, same pattern `'seo'` used) and a new
  Branding section on `/admin/settings` — upload a replacement light or dark logo any time,
  no redeploy needed. Every re-upload overwrites the same fixed Cloudinary key rather than
  creating a new one, so nothing needs updating elsewhere when it changes.
- Corrected `docs/ASSETS.md`'s "Logo → `public/`" row, which this change made flatly wrong.
- Full build notes in `docs/DECISIONS.md` D-52.

**Not done**

- Did not click-test a live re-upload through the new admin UI — verified via type-check,
  build, and reading the code path instead (the upload mechanics themselves were already
  proven by the upload script and the existing media library; only the new fixed-key/
  settings wiring needed checking).
- Favicon and OG image still point at the old `public/logo-icon.png` — the user scoped this
  to the header only, so both were left untouched.
- Not deployed. Local commit only, pending explicit push authorization.

## 2026-07-28 — Session 28: optimistic UI for admin reordering (D-51)

**Done**

- User reported the admin Menu screen (reorder/indent/outdent) and doc-within-category
  reordering both visibly waited on the server round trip before the list updated. An
  inventory of every admin drag/reorder screen found exactly two gaps (category reordering
  in the docs list was already optimistic, and became the reference pattern):
  - `components/admin/nav-manager.tsx` — rewired every mutation (move, indent/outdent,
    create, update, delete) through React 19's `useOptimistic`, dispatched synchronously
    before the server `await`. Indent/outdent's optimistic `sort_order` prediction is
    checked against `setNavParent`'s actual sibling-count logic in `lib/admin/nav.ts` so
    the optimistic position matches what the server will assign.
  - `components/admin/docs-list.tsx` — added `docOrderByCategory` (one order array per
    category, matching the existing `categoryOrder` pattern) so doc-within-category drag
    and up/down-arrow reordering update the row list immediately too.
- Discovered while testing: all eight tools are already in the live header nav (a top-level
  "Tools" dropdown) — the user added them by hand between sessions. Closed O-13 through
  O-19a in `docs/DECISIONS.md`, which still listed them as open.
- Full build notes in `docs/DECISIONS.md` D-51.

**Not done**

- Did not click-test the reorder buttons live — that would be a real write to the
  production `nav_items` table (the live site's actual header nav), so it wasn't done
  without asking first. Verified via `tsc --noEmit`, a full clean rebuild, and line-by-line
  review against the server actions' actual behavior instead.
- Not deployed. Local commit only, pending explicit push authorization.

## 2026-07-28 — Session 27: Grid Generator (D-50)

**Done**

- **Built the Grid Generator** (`/tools/grid`, `/bn/tools/grid`) — the first of Tier 1's two
  roadmap tools in `docs/TOOLS.md` (CSS Units Playground is the other, still unbuilt), and
  the one that explicitly promised "drag items across cells."
- `lib/grid.ts`: track model (`fr`/`px`/`auto`/`minmax`), 1-indexed exclusive-end item
  placement, CSS/Tailwind/React generators mirroring `lib/flexbox.ts`'s conventions, and a
  one-way `grid-template-areas` deriver (items → area string, never the reverse) — verified
  against a holy-grail layout, an overlap case, and a duplicate-name case in a standalone
  Node script before any UI existed.
- Canvas is one real CSS Grid, not two overlaid layers — items and empty-cell drag markers
  are siblings, each placed with its own `gridColumn`/`gridRow`. Drag-to-place: pointerdown
  anchors, pointerenter on further cells updates the live selection, a window-level
  `pointerup` commits; a rectangle crossing an occupied cell is rejected with an
  explanatory note instead of silently clipping.
- Five presets: Holy grail layout (the one Flexbox's flat model couldn't do — D-46), a
  Bootstrap-style 12-column layout (explicit replacement for the old site's dropped
  Bootstrap grid), Dashboard, Named areas demo, Photo grid.
- Lesson link `/css/display-visibility` checked against `scripts/url-map.json` before
  writing it in — the old Jekyll form (`css-display-visibility`) would have been wrong.
- Full build notes in `docs/DECISIONS.md` D-50, including an honest note on what the live
  browser pass could and couldn't verify (see below).

**Not done / flagged**

- Not in the header nav yet (O-19) — reachable via `/tools` regardless.
- Live-verified: single-cell drag-to-place end to end, item delete freeing its cell, all
  three export formats, the derived area string, both locales, the `/tools` index card.
  **Not** independently live-verified: a true multi-cell drag and the mid-drag overlap
  rejection path — this session's browser-automation tool sends a drag as a bare
  press+release with no intermediate move events, so `pointerenter` never fires on
  interior cells. That's a tooling gap (a real mouse fires continuous enter/leave
  transitions per spec), not a known defect — flagged rather than silently claimed tested.
- Not deployed. Local commits only, pending explicit push authorization.

## 2026-07-28 — Session 26: tools index, site-wide scrollbar CSS, two more tools (D-49)

**Done**

- Built `/tools` index page (`/tools`, `/bn/tools`) — the thing `docs/TOOLS.md` had flagged
  as necessary past four tools. Card grid, both locales, in `sitemap.ts`.
- Applied the user's exact minimal scrollbar CSS site-wide via `app/globals.css`
  (`html`/`*::-webkit-scrollbar`, not an opt-in class), light + dark variants. Checked
  `app/layout.tsx` first to confirm `.dark` actually sits on `<html>` itself before writing
  the dark selector — guessing wrong there would have silently never matched.
- **Built the CSS Specificity Calculator** (`/tools/specificity`) — a real spec-correct
  tokenizer (not regex), verified against 14 test cases including `:not()`/`:is()`/`:has()`'s
  max-branch rule and `:where()`'s always-zero rule, all passing before any UI was written.
  Calculate and Compare modes.
- **Built Colour & Contrast Studio** (`/tools/colour`) — palette generation, a real WCAG
  contrast checker (verified against the canonical `#767676` 4.54:1 boundary case),
  colour-blindness simulation, CSS-variable/Tailwind-`@theme` export.
- Full build notes, including two real bugs caught before shipping (a half-broken hover-hint
  mechanism, and repeating the exact `Section`-prop-spread bug from D-48 within the same
  session before catching it), are in `docs/DECISIONS.md` D-49.
- Caught two wrong lesson URLs by checking `scripts/url-map.json` before shipping —
  `/css/specificity` not `/css/css-specificity` (got this wrong on the first attempt, then
  caught it), `/css/colors` confirmed correct.

**Not done**

- Neither new tool is in the header nav yet (O-18) — both reachable via `/tools` regardless.
- Not deployed. Local commits only, pending explicit push authorization.

## 2026-07-28 — Session 25: a real hydration bugfix (D-47) + the scrollbar app (D-48)

**Done**

- User spotted a Next.js hydration console error on the flexbox page mid-session (via
  screenshot) while the scrollbar app was already in progress. **D-47**: root-caused it to
  `useState(defaultState)` calling `uid()`/`crypto.randomUUID()` inside `defaultState()` —
  runs once on the server, once again independently on the client during hydration, two
  different random ids. This affected **all three** previously-shipped tools (box-shadow,
  gradient, flexbox), not just flexbox — it just happened to surface visibly there. Fixed
  by giving each `makeX()` factory an optional id override and having `defaultState()` pass
  fixed literal ids for the initial set. Also root-caused *why testing missed it three
  times*: `read_console_messages`' listener attaches lazily on first call, so "navigate,
  then check console" — this project's verification pattern up to this point — structurally
  can't catch a hydration warning, which fires within milliseconds of navigation. Corrected
  process: attach the listener before navigating, from now on. Both gotchas documented in
  `docs/TOOLS.md`.
- **D-48: Scrollbar App built** (`/tools/scrollbar`) — the fourth and final tool the old
  Jekyll nav advertised and never shipped. Both scrollbar systems (`scrollbar-width`/
  `scrollbar-color` and every `::-webkit-scrollbar` part) generated together from one set of
  colour choices, rendered live via CSS custom properties, an honest cross-browser support
  note, 5 presets, CSS/React output (no Tailwind — core Tailwind has no scrollbar
  utilities). Links to a real lesson (`css/pseudo-elements`) — the first tool that has one.
  Full detail in `docs/DECISIONS.md` D-48.
- Two real bugs caught and fixed before shipping: hover-hint text silently dead on 4 of 6
  field groups (`hintProps()` spread onto `<Section>` instead of a wrapping `<div>` —
  `Section` only destructures `title`/`children`/`action` and silently drops the rest, no
  type error since JSX spread bypasses excess-property checking); and the tool's own
  teaching copy claiming "no arrow glyph is drawn" on scrollbar buttons, which turned out
  false — Chrome draws one automatically, caught by actually looking at a zoomed screenshot.
- Caught a wrong lesson URL before shipping by checking `scripts/url-map.json` instead of
  assuming from the old Jekyll permalink: `/css/pseudo-elements`, not `/css/css-pseudo-
  elements`.
- Noticed (not fixed, out of scope) that doc lesson pages have a duplicated browser tab
  title — logged as O-16.

**Not done**

- Scrollbar App not yet in the header nav (O-17).
- Not deployed. Local commits only, pending explicit push authorization.
- O-16 (title duplication) not investigated further.

## 2026-07-28 — Session 24: flexbox playground (D-46)

**Done**

- User asked for "the next tool" — built off the recommended order from the original
  tool-ideas answer (gradient → flexbox → scrollbar → specificity → contrast studio).
- **D-46: Flexbox Playground built** (`/tools/flexbox`) — every container and per-item
  flex property, live canvas that's also the selection surface, real `ResizeObserver`
  measurements per item, 5 presets, 3 output formats (CSS/Tailwind/React). Full detail in
  `docs/DECISIONS.md` D-46.
- Grepped the old Jekyll `_docs/css` source for real flexbox content before building
  anything — confirmed there's no flexbox lesson at all in the curriculum (worth flagging
  as a content gap separate from this tool).
- Deliberately built the item-reorder mechanic WITHOUT drag — `order` is edited as a
  slider, item badges show fixed DOM position, so the split between visual position and
  HTML order (the actual point of the `order` property) stays visible instead of getting
  collapsed into "just reordering a list."
- Noticed during the live pass that the header nav now shows a top-level "Tools" dropdown,
  not the "Resources" sub-menu structure D-43–D-45 described — logged as O-15, needs
  confirming before the next tool gets added to the nav.

**Not done**

- Flexbox Playground not yet in the header nav.
- Not deployed. Local commits only, pending explicit push authorization.

## 2026-07-28 — Session 23: gradient generator (D-45)

**Done**

- User confirmed the box-shadow generator was pushed and works live.
- Asked for tool ideas for students/developers; answered from `docs/TOOLS.md`'s roadmap
  (built as a register the previous session specifically so this question would have a
  place to live) plus a check against the live site confirming Scrollbar App and Gradient
  Generator both still 404. Saved the full answer into `docs/TOOLS.md`.
- User picked the gradient generator to build next.
- **D-45: gradient generator built** (`/tools/gradient`) — linear/radial/conic, unlimited
  stops via a Figma-style gradient bar (click to insert, drag to move), drag-on-canvas for
  angle/center, sRGB vs OKLCH shown side by side by default using real `in oklch` CSS
  syntax (not simulated — verified the two visibly differ), paste-import, 8 presets, 4
  output formats, undo/redo, share link. Full detail in `docs/DECISIONS.md` D-45.
- Refactored two small duplicated helpers (`splitTopLevel`, `uid`) out of
  `lib/box-shadow.ts` into `lib/color.ts`/`lib/utils.ts` before writing anything new, since
  the gradient parser needed identical logic.
- Expanded `NAMED_COLORS` in `lib/color.ts` from 8 to 25 keywords — caught via a paste-
  import test using `red, yellow, green` (a common real-world example string) before it
  ever reached the live tool.

**Not done**

- Gradient Generator not yet in the header nav — same as box-shadow generator, needs adding
  via Admin → Menu (no migration, no script).
- Not deployed. Local commits only, pending explicit push authorization.

## 2026-07-28 — Session 22: box-shadow generator (D-44) + a stale-cache fix + a dropdown polish

**Done**

- User ran `008-nav-submenu.sql` — confirmed live, then found the Box Model Demo sub-menu
  still wasn't showing. Root cause: `getNavItems()` is correctly wrapped in
  `unstable_cache(['nav-items'], { tags: ['nav'] })`, but the row was inserted by direct
  SQL (bypassing `lib/admin/nav.ts`'s write path, the only place that calls
  `revalidateTag('nav')`) — so Vercel's Data Cache kept serving the pre-migration flat nav
  indefinitely. Same bug *class* as D-40's `getResources()` issue, but this time the code
  was already correct; the gap was purely "a write happened outside the app". Fixed without
  a redeploy by POSTing `{ tag: 'nav', path: '/' }` to the existing `/api/revalidate`
  webhook route with the shared secret. Confirmed via `curl` before/after — sub-menu present
  after.
- Nav dropdown restyled with a subtle open animation (`animate-dropdown-in`: fade + scale
  0.96→1 + translateY -4px→0, `app/globals.css`) after the user asked for something closer
  to a smoothui.dev dropdown example. Scoped to "add animation, keep current a11y behaviour"
  per the user's own choice among three options offered — enter-only (no exit animation,
  no item stagger), respects `prefers-reduced-motion`.
- **D-44: box-shadow generator built in full** (all four tiers from the proposal — user's
  words: "Build it in full"). New: `lib/color.ts`, `lib/box-shadow.ts`,
  `lib/box-shadow-i18n.ts`, `components/tools/box-shadow-demo.tsx`,
  `components/tools/tool-controls.tsx` (extracted shared `Slider`/`Section`/
  `SegmentedControl` out of `box-model-demo.tsx`), both `/tools/box-shadow-generator`
  routes, the `/box-shadow-generator` → new-path redirect, sitemap entries. Full detail
  (feature list, both real bugs found, math verification) in `docs/DECISIONS.md` D-44.

**Not done**

- Box Shadow Generator not yet in the header nav — needs adding as a second child of
  Resources via Admin → Menu (no migration, no script; two clicks in the UI already built
  for this in D-43).
- Not deployed. Everything this session is local-only pending explicit push authorization.
- Saved/recent colour swatches skipped (Tier 2 idea, low value for the added state).
- `smoothShadowLayers()`'s easing curve is a reasonable approximation, not tuned against a
  reference implementation pixel-for-pixel.

## 2026-07-27 — Session 21: nav sub-menus + the interactive box model demo (D-43)

**Done**

- User confirmed `007-resources-editable.sql` ran — O-11 resolved.
- **Nav sub-menus**: `nav_items.parent_id` (migration 008), two levels only, cap enforced
  in `lib/admin/nav.ts` rather than a CHECK (a self-referencing FK can't express "parent
  must be a root" without a trigger). Admin Menu screen gets WordPress-style indent/outdent
  (indent = nest under the sibling above), indented child rows, parent picker, and a delete
  confirm that names how many sub-items cascade.
- **`components/site-nav.tsx`** (new): click-to-open dropdown, not hover — hover dropdowns
  are unreachable on touch and hostile to keyboard. Escape + click-outside close,
  `aria-expanded`/`aria-haspopup`, and the parent's own URL is the first dropdown row so
  nesting a child never orphans the parent page.
- **Box model demo** at `/tools/box-model` + `/bn/tools/box-model` (URL per URLS.md R4;
  301 from the old `/box-model`). Three columns, deep controls (box-sizing, W/H with
  px/%/em/rem, per-side padding/margin/border with link modes, border style + colour
  picker, per-corner radius, editable content text + font size), and all four teaching
  aids.
- **The architectural difference that matters**: the old jQuery tool re-implemented the box
  model in JS and hand-positioned four absolute divs. This applies **real CSS to real
  elements** and lets the browser compute everything; the numbers come from
  `getBoundingClientRect` via `ResizeObserver`, so they can't drift from what's rendered.
  Because box-sizing forces border/padding/content onto one element, "which layer is the
  pointer over" became a geometry question — solved with one coordinate-based `bandAt()`
  handler rather than per-element events.
- **Real contrast bug caught in the live pass**: first palette had a saturated orange
  margin against the default amber border — in dark mode they nearly merged, exactly what
  the user asked to avoid. Margin is now the least-saturated layer, since the border colour
  is user-editable and is therefore the one layer whose contrast can't be guaranteed.

**Verified**: `tsc --noEmit` clean; clean rebuild (`rm -rf .next`) with both tool routes
`○` static; secret grep clean; `/box-model` → 308 → `/tools/box-model`. Live browser pass,
both locales and both themes: presets work, the border-box payoff lands (300px asked →
360px shown → flip to border-box → exactly 300px), pointer band detection is accurate,
explanation panel updates, Bengali page fully translated, console clean.
**Also verified the pre-migration fallback**: with 008 unrun, the header renders a flat nav
with no dropdown and no error.

**Not done**
- 008 not yet run against production (harmless — see the blocking note at the top).
- No mobile nav drawer; the header nav is still `sm:` and up. Real gap as the menu grows.
- Admin Menu nesting not live-tested end-to-end (needs 008 applied first).

---

## 2026-07-27 — Session 20: Resources moves to the editor tier (D-42)

**Done**

- User asked whether editors could manage Resources — they couldn't, left admin-only in
  schema.sql and never moved by D-37/D-38 (which covered docs/media/translations/
  settings but not resources/categories/testimonials).
- Moved Resources to the editor tier at all three enforcement layers: new migration
  `007-resources-editable.sql` (RLS `is_admin()` → `can_edit()`), `proxy.ts`'s
  `ADMIN_ONLY_PREFIXES` (removed `/admin/resources`), `AdminSidebar` (`adminOnly: false`).
  Categories/Settings/Users/Activity/Trash/Menu stay admin-only — scoped to Resources only.

**Verified**: `tsc --noEmit` clean, fully clean rebuild (`rm -rf .next && next build`)
clean, grepped `.next/static/` for secret names — no matches.

**Not done**
- Not live-tested as an actual editor account (would need a second test user) — the RLS
  policy swap is identical in shape to four already-proven-working ones.

---

## 2026-07-27 — Session 19: real thumbnails for all 94 resources, uploaded to Cloudinary (D-41)

**Done**

- User confirmed `006-nav-items.sql` ran successfully — O-10 resolved.
- User pointed at the old site's `_data/resources.yml` (thumbnail filenames) and
  `assets/img/` (the actual 96 preview images) and asked for them uploaded and wired in.
- `scripts/upload-resource-thumbnails.mjs` (new) — matches each `.yml` entry to its
  already-seeded `resources` row by `(name, url)`, uploads to **Cloudinary, not R2**
  (tiny preview images, nowhere near the 10MB `pickBackend()` cutoff), sets
  `thumbnail_url`, and registers each upload in `media` so it's visible in the admin
  Media library too.
- **Real matching bug caught by the dry run, before any write**: two entries failed to
  match because `seed-resources.mjs` (D-40) had corrected "W3Schools Javascript"/
  "W3Schools JQuery" casing to "JavaScript"/"jQuery" by hand while transcribing — this
  script's matcher needed to know about that drift too. Fixed, re-ran dry run: 95/95
  matched (94 unique + one intentionally-deduped Tinypng entry), 0 missing files.
- **Real non-bug worth recording**: first post-upload verification looked exactly like
  D-40's caching bug again (empty thumbnails, empty nav) — but `rm -rf .next` and a fully
  clean rebuild fixed it. Root cause was local: repeated test builds this session had left
  a stale on-disk Data Cache from before the migration/seed existed, and the seed/upload
  scripts write directly to Postgres, bypassing the app's `revalidateTag` calls entirely.
  Doesn't reproduce on a real Vercel deploy (clean container per build), but it's a real
  trap for local verification — **always `rm -rf .next` before a verification rebuild that
  follows a direct-DB script.**

**Verified**: `tsc --noEmit` clean. Queried production directly: 94/94 resources have
`thumbnail_url`, 94/94 have a matching `media` row. Live-checked against a fully clean
rebuild — real Cloudinary thumbnails render on `/resources`, header nav shows "Resources".
Grepped `.next/static/` for secret names — no matches.

---

## 2026-07-27 — Session 18: header nav menu (admin-editable) + real /resources content (D-40)

**Done**

- User pointed at the old Jekyll site's live `/resourses/` page and asked for it here too,
  plus a header nav and an admin screen to manage nav items.
- **Real bug found and fixed**, unrelated to the ask but caught while verifying it:
  `getResources()` (`lib/content.ts`) was never wrapped in `unstable_cache`, but the admin
  create/update/delete actions already called `revalidateTag('resources', ...)` assuming a
  tag that nothing actually cached — every edit's revalidation was a silent no-op, and
  Next's default fetch caching served whatever was in the table at the first production
  build, forever. Only surfaced by an actual `next build && next start` after seeding real
  rows — `next dev` doesn't hit this path the same way. Fixed, and cross-checked every
  other `revalidateTag()` call in the admin layer against every `unstable_cache` tag in
  `lib/content.ts` — nothing else was silently broken.
- **94 real resource links seeded**, not fabricated — `scripts/seed-resources.mjs`
  transcribes `docs-master/docs-master/_data/resources.yml` (the old site's actual data
  file) across 10 groups. Idempotent, ran directly against production (94 inserted, 0
  skipped). Fixed two obvious source bugs while transcribing (a mislabeled "Visit" entry
  → "Vectr"; a duplicate Tinypng row) rather than replicating them. No thumbnails — the
  old previews live on the old Jekyll deploy of this same domain, would 404 after cutover.
- **Header nav**: new `nav_items` table (migration `006-nav-items.sql`, not yet run),
  admin-only writes (same tier as Categories/Resources). Root layout became `async` to
  fetch it once and thread it through `SiteChrome` → `SiteHeader`. External links get
  `target="_blank"` automatically. Seeded with one entry: Resources → `/resources`.
- **New admin Menu screen** (`/admin/menu`, admin-only) — CRUD + arrow reorder.

**Verified**: `tsc --noEmit` clean, `next build` clean. Grepped `.next/static/` for secret
names — no matches. Live-checked twice against a local production build: first run caught
the `getResources()` bug (page showed the old empty state despite 94 rows in the DB),
second run confirmed the fix (real names render) and confirmed the nav's graceful-empty
behavior with the migration not yet applied (no nav shown, no error).

**Not done / blocking**
- `006-nav-items.sql` not yet run against production — see the blocking note at the top of
  this file and O-10 in `DECISIONS.md`. Lower-stakes than 004: nothing breaks, the nav is
  just invisible until it's applied.
- No thumbnails on the seeded resources — admin can add them later via Media upload.
- No mobile nav drawer for the header — fine today at one link, a real gap if the menu
  grows.

---

## 2026-07-27 — Session 17: custom 404 page; Stage 9 SEO foundation; admin SEO screen (D-39)

**Done**

- User confirmed `005-pages-editable.sql` ran successfully — O-9 resolved.
- **Custom 404 page** (`app/not-found.tsx`) — reuses existing motion components
  (HeroReveal/ShimmerButton/BorderBeam/NumberTicker), English-only, matches the old
  Jekyll site's single `404.html`.
- **Stage 9, SEO foundation** — `lib/seo.ts` (new): `SITE_URL`, `buildAlternates()`
  (canonical + hreflang), JSON-LD builders. **Two real bugs caught before shipping**:
  `buildAlternates()`'s first draft would have given the Bengali homepage the *English*
  URL as its own canonical (computed canonical from the wrong path — fixed to take the
  calling page's own path explicitly); `jsonLdScript()`'s bare `JSON.stringify` was
  vulnerable to a doc title containing the literal string `</script>` breaking out of the
  inline script tag — added the standard `<` → `<` escape.
- `app/sitemap.ts` + `app/robots.ts` (new), fully data-driven — a new
  `getAllPublishedPaths()`/`getTranslatedPathsForSitemap()` in `lib/content.ts` (existing
  `getAllDocPaths()` filters out standalone pages, which a sitemap shouldn't). `/about`
  will appear automatically the day it's actually published, never before.
- Canonical + hreflang added to home/category/lesson (en+bn)/about/contact/resources.
  Article JSON-LD on lesson pages (real `datePublished`/`dateModified`). Organization +
  WebSite JSON-LD once in the root layout.
- **New admin SEO screen** (`/admin/seo`, editor-accessible per explicit user request) —
  new `site_settings` key `'seo'` (no migration needed), holds Search Console/Bing
  verification codes for when Stage 10 actually happens. Root layout's static `metadata`
  became `generateMetadata` (async) to serve them as real meta tags.

**Verified**: `tsc --noEmit` clean, `next build` clean (`/robots.txt`/`/sitemap.xml` both
`○` static — confirms the async settings read didn't force the root layout dynamic),
grepped `.next/static/` for secret names — no matches. **Live-checked against a local
production build** (`next start`): real canonical/hreflang/JSON-LD on `/html/intro` and
`/bn/html/intro`, correct sitemap/robots content against the real domain, 404 returns
HTTP 404 with the styled page, `/admin/seo` redirects unauthenticated requests to login.

**Not done**
- Testimonials admin screen — never asked for, still just an unused table.
- Actually registering with Search Console/Bing Webmaster Tools and submitting the
  sitemap (Stage 10) — needs the user's own Google/Microsoft account, outward-facing.

---

## 2026-07-27 — Session 16: dark/light toggle + version label; Settings/Pages split (D-38)

**Done**

- User confirmed Session 15's migration (`004-users.sql`) ran clean — verified
  `role='admin'`, `status='active'` — and the branch was pushed and deployed (`2413296`).
- **Dark/light toggle + build-version label** in the admin sidebar footer: the panel has
  no header of its own (`SiteChrome` hides the public one on `/admin/*`), so there was no
  way to switch theme from inside it. Version reads `VERCEL_GIT_COMMIT_SHA` in production
  (`git rev-parse --short HEAD` fallback for local dev) — `lib/admin/version.ts`.
- **Settings/Pages split**, per user request: the free-tier usage widget moves from
  Dashboard into Settings (now admin-only-and-only-that), and the home-page copy editor
  (hero/about-band, previously living in Settings) moves to a new **Pages** screen that
  editors can also reach — "contents of different pages, that are still to be added."
  `components/admin/settings-manager.tsx` renamed to `pages-manager.tsx`, same component.
- **New migration, `005-pages-editable.sql`**: `site_settings`'s RLS policy was still
  `is_admin()`-only from schema.sql — the same class of gap D-37 caught for
  `doc_translations`, this time for the table backing the new editor-reachable Pages
  screen. Opens to `can_edit()`.

**Verified**: `tsc --noEmit` clean, `next build` clean (`/admin/pages` new and `ƒ`
dynamic, no regressions on the 300+ public static/SSG routes), grepped `.next/static/` for
secret names — no matches.

**Not done / blocking**
- `005-pages-editable.sql` not yet run against production. Lower-stakes than 004 — skipping
  it doesn't lock anyone out, an editor just hits a save error on `/admin/pages` until it's
  applied. See the blocking note at the top of this file and O-9 in `DECISIONS.md`.

---

## 2026-07-27 — Session 15: Users, roles, revision history, activity log, soft delete (D-37)

**Done**

- User asked for a "Users" feature (multiple contributors, admin add/edit/delete/block,
  "in depth review of what every user is doing"). Scoped it with `AskUserQuestion` first:
  2 roles (admin/editor, both publish), activity feed + revision history, admin-set temp
  passwords, admin-only soft-delete. Built all of it — see D-37 for the full writeup.
- **`profiles` table replaces the JWT `app_metadata` role check** — a JWT claim doesn't
  update until token refresh (up to an hour), which made "block this user" too slow.
  `is_admin()`/`can_edit()` rewritten to read `profiles`; every RLS policy across all 9
  tables re-permissions itself through those two functions. `proxy.ts` now redirects
  blocked/unknown users on their very next request.
- **Real gap caught during review, fixed before commit**: `doc_translations`'
  RLS policy (002-i18n.sql) was still `is_admin()`-only — would have silently blocked
  editors from saving Bengali translations. Moved to `can_edit()` alongside docs/media.
- **Soft delete** (`docs.deleted_at` + a BEFORE UPDATE trigger that blocks the column
  unless `is_admin()`) with a Trash screen + restore. Deliberately leaves `status`/
  `published_at` untouched on delete — an earlier draft cleared them, which would have
  unlocked a previously-published doc's slug field on restore, a real risk against the
  URL-preservation rule (CLAUDE.md §3.2). `path`/`(category_id, slug)` unique constraints
  became partial indexes (`where deleted_at is null`) so a soft-deleted row doesn't
  permanently squat its path.
- **Revision history**: every `saveDoc` snapshots into `doc_revisions` (capped 20/doc,
  oldest pruned). New "History" panel in the doc editor diffs by block id
  (added/changed/removed), not raw JSON — restoring snapshots the current state first, so
  it's never a one-way trip either.
- **Activity log**, wired into every existing admin action (~15 call sites): doc/media/
  category/resource/settings/translation/user CRUD. Append-only, admin-only reads. Stated
  ceiling in the doc, not glossed over: only catches what goes through the app — a script
  run or a direct Studio edit has no attributable session.
- **Mid-build, user added**: *"make sure that even admin can't delete admin by mistake."*
  `deleteUser` now refuses outright unless the target is demoted to editor first — a
  deliberate two-step process, no single click removes an admin account.
- `/admin/users`, `/admin/activity`, `/admin/trash` — new admin-only screens, sidebar
  filters them out entirely for editors (not just grayed — proxy.ts also redirects a
  direct navigation).

**Verified**: `tsc --noEmit` clean, `next build` clean (three new dynamic routes, no
regression on 300+ static/SSG public routes), grepped `.next/static/` for service-role/R2/
Cloudinary secret names — no matches.

**Not done / blocking**
- **Not live-tested.** `supabase/migrations/004-users.sql` has not been run against
  production — doing so is a schema change against the live database, the user's action,
  not mine. See the blocking note at the top of this file and O-8 in `DECISIONS.md`.
  Deploying this code before running the migration locks the existing admin out of
  `/admin` (the `profiles` lookup fails, every request redirects to login).

---

## 2026-07-27 — Session 14: R2 credentials, Stage 7 Phases 6–9 (admin panel essentially done), Leads/contact-form dropped

**Done**

- **Cloudflare R2 wired up** (resolves O-7, D-30) — user provided bucket screenshot +
  credentials, added to `.env.local` and Vercel themselves. Verified full round-trip
  (PutObject → HeadObject → public fetch → DeleteObject) with a throwaway script, deleted
  after use. Found and fixed a real bug along the way: the `.env.local` parser regex
  (`scripts/_test-r2.mjs`, `scripts/backfill-media.mjs`) didn't match variable names
  containing digits — every `R2_*` var silently failed to load. Fixed the regex.
- **Real content-loss bug found and fixed before building on top of it**: `callout`/
  `video` blocks had no `case` in `block-renderer.tsx`, silently rendering nothing — 18
  real callout blocks had been invisible on the live site since session 9. Fixed, verified
  live (D-31).
- **Phase 6** — remaining block editors: callout, video, and Try It Yourself (mode + per-
  file tabs + live sandboxed-iframe preview, reusing `lib/tryit.ts` directly rather than
  the public `TryIt` component). D-32.
- **Phase 7** — Bengali translation editor (`/admin/docs/[id]/bn`), two columns aligned by
  block id, "Copy from English" per translatable block, heading anchors forced to match
  English rather than recomputed from Bengali text. D-33.
- **Admin chrome rebuilt** per user feedback: persistent left sidebar (`AdminSidebar`,
  disabled/grayed entries for unbuilt screens), `SiteChrome` added to the root layout so
  the public header/footer no longer render above `/admin/*` (real layout bug — was
  breaking the sidebar's `h-screen`), media library now filters by file type
  (WordPress-style All/Images/Videos/Files tabs) and every thumbnail links to the actual
  file. D-34.
- **Phase 8** — Categories CRUD (FK-restrict delete blocked with a plain message), Site
  Settings (homepage hero + about-band text only — icon overrides and footer text
  deliberately skipped, see D-35 for why), `/about/` route + a real bug fix
  (`getAllDocPaths`/`getTranslatedDocPaths` didn't handle slash-less standalone-page
  paths). D-35.
- **Phase 9** — Resources screen + public `/resources/` page (spelling fixed from Jekyll's
  `/resourses/`), Dashboard rebuilt with real counts + usage panel + recently-edited list,
  daily backup GitHub Action (pings DB to reset the 7-day inactivity pause, exports every
  doc to `backup/` — **already ran once against real production data**, 150 `.mdx` files +
  `docs.json` now in the repo). D-36.
- **User feedback, acted on same session**: *"i don't want the leads functionlity here,
  the contact page too won't have any contact form, just the basic info of our institute
  and if someone want to contact they can visit the main website's contact form."* Removed
  the `Leads` nav entry (never had a route — nothing else to delete) and built
  `app/contact/page.tsx` as a static page (Habra/West Bengal wording reused from the
  homepage about-band, outbound link to `learncomputer.in/contact`) — no form, no `leads`
  table use, O-2 resolved by removal. D-36.
- Twice this session, a native blocking dialog (`confirm()`, then `alert()`) froze Chrome
  DevTools automation mid-verification — both replaced with the `setError()` inline-banner
  pattern already used everywhere else in the admin panel.

**Verified**: `tsc --noEmit` clean, `next build` clean (`/contact`/`/resources` static,
`/admin/*` dynamic as expected, no accidental SSR regression on doc/category pages),
`.next/static/` grepped for service-role/R2/Cloudinary secret names — no matches. Dashboard
and Categories/Settings/Resources screens checked live against real production data.

**Not done / still open**
- Two GitHub repo secrets for the backup workflow still need adding by the user (see
  "Also still open" above).
- Testimonials screen (in `docs/ADMIN.md`'s original screen list) was never asked for and
  wasn't built — no `testimonials` admin UI exists. Revisit only if asked.

---

## 2026-07-27 — Session 13: first Vercel deploy, motion-based UI component pass

**Done**

- **First real deploy.** User imported the GitHub repo into Vercel; live preview domain
  is `lca-docs.vercel.app` (project was renamed after creation from `docs-react`). Walked
  through the import screen (Application Preset → Next.js, Root Directory `./`, all 8
  `.env.local` vars mirrored in). `next build` output (323 static/SSG routes, 0 dynamic
  except `/api/revalidate`) carried over cleanly.
- **UI component pass from SmoothUI/MagicUI**, user's explicit request ("add whatever is
  possible"). Flagged the conflict with the documented perf budget and the "no animation
  on lesson content" rule first; user chose to go broad and relax the budget rather than a
  curated subset — see D-20 for the full decision.
- Added `motion` as a real dependency + `components/magic/` (`BorderBeam`, `Marquee`,
  `ShimmerButton`, `MagicCard`, `NumberTicker`, `HeroReveal`), a sliding tab indicator on
  Try It Yourself, and a copy-button check bounce. Wired into the homepage (hero, stats,
  subject cards, coming-soon section, about band) and category index pages (lesson cards).
  Kept confetti/particles/globe/GSAP-shader pieces out — pure decoration, no fit here, and
  GSAP would've been a second animation dependency for nothing. Full list + rationale in
  `docs/UI.md`.
- **Verified**: `tsc --noEmit` clean, `next build` still shows every doc/category page as
  `●`/`○` (no accidental SSR regression), and a live browser pass in both themes on the
  homepage and a JS lesson page — hero fade-in, number ticker count-up, shimmer CTA,
  border-beam, cursor-tracked card spotlight, and the marquee all confirmed working.

**Not done**

- Copy-button check-bounce specifically wasn't caught on screenshot (probably automation
  round-trip timing outrunning the 1.5s window, not a real bug — see D-20).

**Follow-ups, same session, after user review**

- **Real bug**: NumberTicker (hero stats row) got stuck at 0 for "lessons" on the user's
  phone while "Subjects"/"Languages" showed correct settled values — mathematically
  impossible from normal animation lag (all three share one spring, so if two had reached
  their exact targets the third couldn't still be at exactly 0). Root cause: the
  `useInView()` scroll-gate, copied from MagicUI's below-the-fold pattern, doesn't fit
  this always-above-the-fold usage and likely raced against the hero's own mount
  animation on that device. Removed the gate; animates unconditionally on mount. Fixed,
  committed, pushed (`38ea7f9`).
- Committed and pushed all of this session's work (3 commits: UI component pass, route
  progress bar, docs) plus the NumberTicker fix — `main` is fully in sync with what's
  deployed.
- **Supabase Database Webhook UI is broken on this project** — fails with `schema
  "supabase_functions" does not exist`, a platform provisioning gap, not a mistake in
  setup. Worked around with a hand-rolled `pg_net` trigger (Vault-stored secret,
  `SECURITY DEFINER` function, attached to `docs`/`doc_translations`/`categories`) that
  calls the same `/api/revalidate` endpoint. **User verified it live** — Stage 6 is now
  fully live, not just code-complete. Full writeup: D-21.

**Stage 7, Phase 0 — same session, after the above**

Read the pre-existing `docs/ADMIN-PLAN.md` (thorough, real content audit — hardcoded
homepage copy, `/about/` reusing `docs` via nullable `category_id`, 11-screen breakdown,
9-phase build order). Confirmed with the user to start at Phase 0 (its own recommendation):
spike Tiptap in isolation before building any editor UI around it, same precaution that
would have caught CodeMirror's failure (D-19) in an hour instead of two.

**Tiptap v3 works** — installed, verified via a throwaway route (typed input at the
correct cursor position, `Ctrl+B` correctly produced `<strong>` via `getHTML()`, zero
console errors, clean production build), then deleted the spike files once the result was
recorded. No textarea fallback needed for the `richtext` block editor. Full writeup: D-22.

**Stage 7, Phase 1 — same session**

Built the migration (`supabase/migrations/003-admin.sql`), the scoped `proxy.ts` auth
guard (`/admin/:path*` only, `getUser()` not `getSession()`), `/admin/login`, and a bare
`/admin` dashboard stub. Verified: public route tree still all `●`/`○` after `next build`;
unauthenticated `/admin` correctly 307s to `/admin/login` with no loop; a bad-credentials
submit hits real Supabase Auth and shows "Invalid login credentials" cleanly. **User
verified the successful-login path** — signed in with the real admin credentials, reached
the `/admin` dashboard stub, email shown correctly, sign-out present. Phase 1's guard +
login loop is fully confirmed, both halves. Full writeup: D-23.

**Stage 7, Phase 2 — same session**

Migration confirmed run by the user. Asked how to handle `sort_order` (wrong for all 150
rows) — user chose to ship the docs list screen only, fix the actual sequence later
through the UI rather than work out correct ordering right now.

Built `/admin/docs`: filter (category/status/title), checkboxes + bulk publish, editable
sort-order per row + "Save order," inline "New doc" form. `lib/admin/docs.ts` holds the
Server Actions, all revalidating the same way the eventual publish flow will. Found and
fixed a real bug in passing: `lib/supabase/server.ts` was typed against the still-empty
`Database` stub, making every admin write infer `never` — same class of issue already
worked around in `lib/supabase/public.ts`; untyped it, nothing else imports this client.

Verified: `next build` unchanged public route tree, `/admin/docs` correctly dynamic,
unauthenticated access redirects to login same as `/admin`. Full writeup: D-24.

**Reorder UX redone, same session, right after the user tried it**

Immediate feedback: the plain number input was confusing and hard to keep consistent
across up to 36 rows. Offered drag-and-drop, up/down arrows, or numbers-but-grouped —
user chose to combine drag-and-drop *and* arrow buttons rather than pick one.

Rebuilt the screen grouped by category (collapsible) with `@dnd-kit` sortable lists, drag
handle + ↑/↓ per row. Reordering disabled with a note whenever a status/title filter is
active, since a filtered subset hides same-category siblings and reordering it would
corrupt their true order. dnd-kit's peer range is as loose as CodeMirror's was, so this
got the same real-verification treatment as D-19/D-22 — via a throwaway `/dnd-spike`
route with fake data: proved the reorder *logic* first (an arrow click produced the
expected "invalid uuid" error, meaning the full chain to a real DB call works), then
found the drag itself silently not activating, root-caused to synthetic `PointerEvent`s
needing `isPrimary: true` (dnd-kit's `PointerSensor` requires it, unset by default) — once
added, the drag visibly activated (opacity/transform live-tracking the pointer) and the
dev server log showed a fully correct reordered payload. **dnd-kit works correctly in
this React 19 stack** — a real pass, not a CodeMirror-style silent failure. Full
writeup: D-25.

**Category-level reordering, same session, right after**

User asked for the 8 top-level category headers (Computer Basics, HTML, CSS, ...) to get
the same drag+arrows treatment, not just lessons within a category. Added
`saveCategoryOrder` (`lib/admin/categories.ts`) and made the category headers themselves a
second, independent `@dnd-kit` sortable list layered around the existing per-category doc
lists. Verified the same rigorous way — extended the throwaway spike route with
category-level mock data, confirmed both the arrow-click and the real drag gesture produce
correctly reordered payloads to the real Server Action, erroring only on fake ids. Full
writeup: D-26.

**Not verified either time**: the actual authenticated `/admin/docs` screen — Claude
doesn't have the admin password, same gap as Phase 1's login test.

**Stage 7, Phase 3 — same session: the doc/block editor**

"The project," per ADMIN-PLAN.md. Built `/admin/docs/[id]`: metadata pane (title, slug,
category-or-standalone, path, meta fields, sort order, status) plus editors for the four
block types the plan scoped to this phase — `richtext` (Tiptap, with a real toolbar this
time — bold/italic/strike/lists/blockquote/link — headings disabled inside it since those
are their own block type), `heading` (with a live anchor preview), `code`, `table`
(add/remove row & column). The other five real block types in live content (`image`,
`loop`, `callout`, `tryit`, `video`, `file`, `quiz`) render as a read-only placeholder that
still round-trips through save untouched — Phases 4-6 add their editors, this phase must
not corrupt what it can't yet edit.

Richtext is sanitized server-side on every save (new `sanitize-html` dependency) since
Tiptap's output lands in `dangerouslySetInnerHTML` on a public page. Heading anchors use a
straight port of `scripts/extract-docs.mjs`'s dedup algorithm (`lib/admin/anchors.ts`),
shared between the save action and the editor's live preview so they can never disagree.
Publish = save current edits then flip status (reuses `setDocStatus` from the docs list —
one code path that ever makes a doc live); plain Save alone revalidates automatically
whenever the doc is already published.

**Verified thoroughly** via a throwaway `/doc-editor-spike` route (one block of each
supported type, plus an `image` block and two headings with identical text): real Tiptap
editing worked, the duplicate heading correctly got `#what-is-html-2` live, the table's
row/column controls worked, the unsupported block rendered its placeholder without
breaking anything, block reordering worked, and Save called the real Server Action
end-to-end (dev log confirmed the full payload reaching a real DB call, erroring only on
the spike's fake id — same proof pattern as D-25/D-26). Errors now surface inline in the
UI instead of crashing the page. `next build` clean, public route tree unchanged, and
grepped `.next/static/` for leaked secrets per ADMIN-PLAN.md §7 — clean. Full writeup:
D-27.

**Not verified**: the actual authenticated screen against a real lesson — same gap as
every screen so far, Claude doesn't have the admin password.

**Stage 7, Phase 4 — same session: draft preview + unsaved-changes warning**

User confirmed Phase 3 looked good, asked to keep going. Built the preview route
(`/admin/docs/[id]/preview`) exactly per plan — dynamic, admin-only via the existing
`proxy.ts` guard (zero new code needed there), reusing the same `<BlockRenderer>` the
public site uses. A draft is already invisible on the public route today via the
original schema's RLS policy, not new code from this phase. The editor's new "Preview"
button saves first if dirty, then opens the preview in a new tab, so it never shows stale
content. Also added a native `beforeunload` warning for unsaved changes — the rest of
§4.9's "autosave writes drafts" concern was already moot since Phase 3 has no autosave at
all (every save is an explicit click).

Verified: unauthenticated preview access redirects to login same as every other admin
route; a throwaway spike confirmed the preview banner + `<BlockRenderer>` render
correctly, including real Shiki syntax highlighting and a working copy button inside the
dynamic admin context. `next build` clean, public route tree unchanged. Full writeup: D-28.

**Stage 7, Phase 5 — same session: media library, backfill, image/loop/file editors**

Discovered the `media` table (new in migration 003) was empty next to 209 real assets
already live — wrote `scripts/backfill-media.mjs` to index them. First pass (dedicated
`image`/`loop`/`file` blocks only) found just 15; the real majority turned out to be full
Cloudinary URLs embedded as raw `<img>` tags inside `richtext`/`callout` HTML, which the
extractor's top-level-only walker never pulled into their own block. Rewrote the script to
parse that HTML with cheerio and derive publicIds from the full URLs. Also checked
`doc_translations` — zero new assets found, confirming Bengali content reuses the same
media as English, as intended. Final: **98 unique assets**, backfilled for real.

Found and fixed a real, pre-existing bug while building on `lib/storage.ts`:
`uploadFile()` never actually passed `'video'` as the Cloudinary resource type — any video
upload through it would have silently gone up as a raw file. Fixed.

Built `/admin/media` (grid, upload, inline alt editing, delete-with-reference-check) and
picker-based editors for `image`/`loop`/`file` blocks, each with an inline "upload new"
fallback. `findMediaReferences` scans both `docs` and `doc_translations` in JS (not a
jsonb containment query as the plan suggested) since a publicId can appear as a substring
of a full embedded URL, which containment can't match — verified correct against a real
asset, returning both its English and Bengali referencing pages.

**Real gap found, not code**: R2 credentials aren't in `.env.local` at all, despite R2
having been used during the original migration. Uploads ≥10 MB will fail with a clear,
specific error rather than a cryptic one — not blocking day-to-day use, but worth fixing
(O-7).

**Automation note**: an attempt to safely test the delete button's confirm() dialog by
monkey-patching `window.confirm` backfired and froze the tab with a real native dialog —
recovered by opening a fresh tab, then re-verified the same logic through a confirm()-free
route instead. Full writeup: D-29.

**R2 credentials recovered, same session, right after**

The original migration's bucket (`lca-docs-files`) still existed — user found it via its
Public Development URL matching the exact host already known from `pdf-map.json`,
generated a fresh scoped API token, added all 5 vars to `.env.local`. Verified for real via
a direct S3-client script (PutObject/HeadObject/public-fetch/DeleteObject, bypassing the
10 MB routing threshold rather than needing a huge dummy file) — full pipeline confirmed
working. Caught and fixed a latent bug in the verification tooling itself along the way
(env-parsing regex didn't match variable names containing digits, so every `R2_*` var
silently failed to load) — the real app was never affected, only the throwaway test
script and `backfill-media.mjs` shared the same fragile pattern; both fixed. O-7 resolved
— D-30. **Still needs mirroring into Vercel's env vars** before production uploads ≥10 MB
will work; `.env.local` only covers local/dev.

**R2 credentials recovered and verified — same session, right after**

Bucket from the original migration (`lca-docs-files`) still existed. User generated a
fresh scoped API token, added all 5 vars to `.env.local`, then confirmed they're mirrored
into Vercel too. Verified for real via a direct S3-client script (bypassing the 10 MB
routing threshold) — full PutObject/HeadObject/public-fetch/DeleteObject pipeline
confirmed working. O-7 resolved. Full writeup: D-30.

**Stage 7, Phase 6 — same session: callout, video, tryit editors**

Before building an editor for `callout`/`video`, checked whether any real content already
used these types — found **18 real `callout` blocks live in the Programming category**
(session 9) that had been **silently rendering as nothing on the public site since session
9**, because `block-renderer.tsx`'s switch had no case for either type. Confirmed directly:
`programming/intro`'s "No setup required" tip was completely absent from the rendered
page. Fixed the public renderer first (own commit, before the editor work) — 4-variant
callout styling, YouTube/Cloudinary video embeds — then verified the fix in a real
production build. Full writeup: D-31.

Then built the actual Phase 6 editors: `CalloutBlockEditor` (reuses `RichTextBlockEditor`
for the body), `VideoBlockEditor` (plain fields, no media-library picker — a video ID
isn't something the library indexes), and `TryItBlockEditor` (mode + per-file tabs + a
live sandboxed-iframe preview via the same `lib/tryit.ts` functions the public site uses —
deliberately not the public `TryIt` component itself, which resets to its own original
content rather than handing edits back to a parent). Verified via a live spike: all three
render real content correctly, the Run button correctly rebuilds the iframe. Couldn't
verify an actual click *inside* the sandboxed iframe via automation — the sandbox's
`allow-scripts`-without-`allow-same-origin` deliberately makes its contents invisible to
both JS and the accessibility tree, not something this tooling can reach by design. The
underlying mechanism is identical to the public `TryIt` component, already proven with
real click interactivity in session 12. Full writeup: D-32.

**Stage 7's "every block type gets an editor" work is now complete** except `quiz` (zero
rows, deliberately deferred).

**Stage 7, Phase 7 — same session: the Bengali translation editor**

Built `/admin/docs/[id]/bn` — two columns aligned by block id, English read-only left,
Bengali editable right, which is the whole feature (makes a partial translation visually
obvious, the exact bug class session 9 caught by hand). Only richtext/heading/table/
callout are translatable; code and every media/structural block type stay locked to
English (code must be byte-identical per the project's own rule; the rest have no natural
translated content today). Heading anchors are never recomputed from Bengali text — always
copied from the matching English block by id, so deep links resolve to the same fragment
in both locales, enforcing in code a rule the manual translation scripts already followed
by hand. Block order/set on save always derives from English's current blocks, never
trusted from client state, so an out-of-sequence "Copy from English" can't land in the
wrong position and a since-deleted English block's orphaned translation gets dropped
automatically. Reused the exact same block editor components the English editor uses.
Extracted `lib/admin/sanitize.ts` out of `lib/admin/doc.ts` so both editors share one
sanitization rule.

Verified via a live spike (translated heading/richtext, correctly-locked code block, one
deliberately untranslated heading): rendered exactly as designed, "Copy from English"
correctly populated the empty slot, Save reached the real Server Action end-to-end. `next
build` clean, public route tree unchanged. Full writeup: D-33.

**Stage 7 now covers every planned screen except Categories/Settings (Phase 8) and
Resources/Dashboard (Phase 9).**

**Admin chrome pass — same session, user feedback on the screens above**

Added a persistent left sidebar (`AdminChrome`/`AdminSidebar`) — Dashboard/Docs/Media
active, Categories/Settings/Resources/Leads shown disabled until Phase 8/9 build them.
Caught a real layout bug while verifying: the public site's header was still rendering
above the admin panel (root layout wraps everything), pushing the sidebar's full-height
layout past the actual viewport. Fixed by extracting `SiteChrome` to skip the public
header/footer entirely on `/admin/*` — the admin panel is its own application surface now,
not a page dressed in the public site's chrome. Media library got a WordPress-style
type filter (All/Images/Videos/Files, live counts) and each thumbnail now links to the
actual file. Verified live against real data — this browser tab still had a valid session
from earlier testing, so the sidebar, filter, and view-links were all checked directly
rather than through a spike. Full writeup: D-34.

**Next session — start here**

1. Open a real lesson in `/admin/docs/[id]` once deployed and confirm editing/saving
   works — still the first time real content (not spike data) passes through any of this
   session's editors. Also try `/admin/media` (upload + place an image) and
   `/admin/docs/[id]/bn` (translate a block on a real lesson) for the same reason.
2. Verify the callout fix (D-31) on the deployed site — check `/programming/intro` (and
   its Bengali translation) actually shows the "No setup required" tip now.
3. `generateMetadata` staleness (O-5) still open.

**Stage 7, Phase 8 — same session: categories, site settings, `/about/` mechanism**

Categories screen: CRUD, doc count per row, delete surfaces the FK restrict violation as
a plain message. Settings screen: scoped down to homepage hero + about-band text only —
feature/coming-soon icons stay hardcoded (CLAUDE.md §4 bans runtime icon loading) and
footer text stays hardcoded too (`SiteFooter`'s client-side locale derivation exists
specifically to avoid the D-18 root-layout pitfall; restructuring it for a copyright-line
override wasn't worth it). Overrides layer on `lib/i18n.ts`'s existing defaults via `||`
(not `??`, so an explicitly-cleared field falls back correctly) — every `site_settings`
row is empty today, so this had to be provably safe before shipping.

`/about/` mechanism: the standalone-page support was already there since Phase 3 (nullable
`category_id`), just needed the actual route plus a real bug ADMIN-PLAN.md flagged in
advance — `getAllDocPaths()`/`getTranslatedDocPaths()` split `path` on `/`, and a
slash-less path like `about` would break `generateStaticParams`. Fixed. Deliberately did
**not** write real About copy — that's O-1, a content decision, not built here.

**Real bug caught and fixed before commit**: the delete-blocked message used `alert()`,
the same class of blocking native dialog that froze the browser tab in D-29 - fixed to the
inline-error pattern every other screen already uses.

Verified thoroughly including a live homepage regression check (this phase touches
already-shipped code): curled the homepage HTML directly, confirmed hero text renders
byte-identical to before with empty settings. Categories and Settings screens checked live
against real data via the still-authenticated tab. `next build` clean. Full writeup: D-35.

**Stage 7 now has every screen except Resources + the usage dashboard (Phase 9).**

---

### Stage board

| # | Stage | Status | Notes |
|---|---|---|---|
| 0 | Baseline & URL inventory | 🟨 partial | `urls-before.txt` done. Search Console export + `git tag pre-migration` outstanding |
| 1 | Scaffold Next.js 16 + Tailwind + shadcn | ✅ **DONE** | Next 16.2.11, Tailwind v4, shadcn (manual), unplugin-icons, Supabase clients |
| 2 | Supabase schema + RLS + auth | ✅ **DONE** | Schema live on `ipurerfngdvoxbypfdzt`. Admin user created (learncomputerseo@gmail.com — password in user's password manager, never stored here). `auth.is_admin()` moved to `public.is_admin()` — SQL editor role has no CREATE on the `auth` schema itself |
| 3 | **Extraction: 132 HTML docs → Supabase** ⭐ | ✅ **DONE** | 131 rows written and verified. Re-run once more in session 5 after a table-extraction bug fix — see below |
| 4 | Assets → Cloudinary + R2 | ✅ **DONE** | 18 PDFs + 191 images/GIFs migrated (sessions 5–6). See [ASSETS.md](ASSETS.md) |
| 5 | Public site build | ✅ **DONE** | Home + 1 lesson page built (session 7), revised on user feedback — accordion sidebar, real branding, wider layout (session 8). Category index pages (card-grid lesson lists) + persistent/independently-scrolling sidebar + mobile drawer + prev/next + homepage redesign (session 10) |
| 6 | ISR + revalidation webhook · Try It editor | ✅ **DONE, live** | Revalidation (session 11): webhook + tag-based caching + a real SSR bug fix. Database Webhooks UI was broken on this project (D-21) — replaced with a hand-rolled pg_net trigger, user verified live in production (session 13). Try It (session 12): HTML/CSS/JS + React, verified working — textarea not CodeMirror, see D-19 |
| 7 | Admin panel + usage panel + daily keep-alive/backup | ⬜ | spec in [ADMIN.md](ADMIN.md). Also where `sort_order` gets fixed |
| 8 | Search (Postgres FTS) + contact form | ⬜ | both are new functionality, not migration |
| 9 | **SEO foundation** | ⬜ | ~~highest-risk~~ → low risk / high upside. D-12 confirmed |
| 10 | Cutover to Vercel | ⬜ | **+ set up Search Console & Bing, submit sitemap** |
| 11 | Post-launch watch | ⬜ | watching for **first indexing** |

### Measured facts worth not re-deriving

Full detail and method in **[RESEARCH.md](RESEARCH.md)**.

- **Extraction is done, not just safe.** 131 rows live in Supabase. 64 clean · 52 mechanical · **15 demo** · 0 fail — dry-run and DB-write matched exactly. Verified 2026-07-25.
- **URL completeness confirmed**: all 140 baseline URLs accounted for — 131 doc rows + 1 duplicate merged into a redirect + 8 standalone pages (home, about, contact, syllabus, resourses, box-model, box-shadow-generator, 404) that were never part of `_docs/` and get hand-built pages in Stage 5.
- **Residue check: clean.** Grepped every block for `{%`, `{{`, `col-md-`, `class="loader"`. One hit — turned out to be React JSX `style={{...}}` in a legitimate code sample (`react/introduction`), not leftover Liquid/Bootstrap. No real residue found.
- Content: **1.1 MB raw**, 132 files, avg 8.3 KB, 4,687 top-level blocks. In Postgres ≈ **5 MB of 500 MB — about 1%.**
- **Assets fully migrated — not just measured.** 18/18 PDFs + 191/191 images/GIFs live on
  Cloudinary/R2. 0 residual old-path references anywhere in the DB, confirmed by direct
  query. GIF→MP4 conversion (D-15) took the 7 large color-theory animations from 51.5 MB to
  6.7 MB, an 87% reduction. Orphaned assets (198 files, 27.5 MB) were never uploaded — and
  never touched in the read-only source either, since "prune" here just means "don't
  migrate it," not delete anything.
- Links: 131 distinct internal, **89 already broken on the live site today**.
- Live URLs: **140** (`urls-before.txt`).
- URL map: **131 entries** in `scripts/url-map.json` (132 − 1 redirect for duplicate poster page).
- Categories: **8** — `basics` 1 · `css` 35 · `design` 17 · `html` 36 · `javascript` 28 · `photoshop` 12 · `programming` 19 · `react` 2 (150 lessons total; the `7`/`131` figures elsewhere in this section predate the Programming category added in session 9).
- Stack: **Next.js 16.2.x LTS** · Tailwind v4 · shadcn/ui (Radix) · Supabase free = 500 MB / 5 GB egress / **2 projects max**.

---

## 2026-07-26 — Session 10: Photoshop translation finished; sidebar/UX rework; category index pages

Opened by finishing the last translation batch (Photoshop, 12/12 — see "Current state"
above), then moved to a run of user-reported UX issues and one explicitly-requested feature.

**Done**

- **Sidebar reload bug (real, user-reported)** — clicking between lessons showed the sidebar
  flashing/rebuilding on every navigation. Root cause: `DocSidebar` was rendered inside
  `LessonContent`, i.e. inside the same Suspense boundary `loading.tsx` wraps, so the whole
  page (sidebar included) fell back to a skeleton on every click. Fixed by moving the sidebar
  into a `layout.tsx` (outside that Suspense boundary) and decoupling active-item
  highlighting from a server-passed `activePath` prop to a client-side `usePathname()` read
  in `SidebarNav` — the sidebar no longer depends on route params at all, so it doesn't
  re-render on navigation.
- **Independent sidebar scroll (also reported)** — sidebar was scrolling together with the
  page instead of having its own scrollbar like VitePress. Fixed with `sticky` + a bounded
  height (`h-[calc(100vh-3.5rem)]`) + its own `overflow-y-auto` on the `nav` element.
- **Prev/Next lesson buttons**, VitePress-style — new `getAdjacentDocs()` in `lib/content.ts`
  flattens the (already locale-aware, correctly ordered) sidebar tree and looks up the
  doc before/after the current path; rendered at the bottom of every lesson in both locales.
- **Footer/homepage copy trim** (user request) — removed "Free to use, for everyone." /
  "সবার জন্য সম্পূর্ণ ফ্রি" from the footer, and the "Completely free" feature card from the
  homepage (grid dropped from 3 to 2 columns to match).
- **Accordion icon bug (real, screenshot-reported)** — opening a sidebar category rotated
  the category's own logo badge (e.g. the JS icon), not just the chevron. Cause: the rotate
  rule targeted `[data-state=open]>svg` — *any* direct SVG child of the trigger, which
  matched both icons. Fixed by scoping rotation to the chevron specifically via a
  `group`/`group-data-[state=open]` pair instead of a broad child selector.
- **"Intro to Programming" had no sidebar/homepage icon** — `CATEGORY_ICONS` map was missing
  a `programming` entry (added in session 9 but never given an icon). Added `Code2` (lucide).
- **Homepage redesign** (user request: "make it more beautiful, add more text, we'll add
  WordPress/Python etc. later") — researched tone/content from learncomputer.in (Habra
  training institute, JS/Python/WordPress/AI courses, hands-on training angle) for ideas,
  without copying its "for our students" framing (`CLAUDE.md` non-negotiable: public/free
  framing only). Added: a dynamic lessons/subjects/languages stat row (was previously a
  static, now-stale "7 subjects" hardcode — fixed to be computed), a third feature card
  ("Available in Bengali too" — real differentiator, not a re-add of the removed "free"
  card), a "More subjects on the way" section (WordPress/Python/Node.js/AI, via real
  `logos:*` Iconify icons — found and fixed a dark-mode contrast bug where WordPress/OpenAI's
  brand marks are dark-on-transparent and nearly invisible on a dark card; gave every
  coming-soon icon a theme-independent white circular backing), and a closing "from the team
  behind Learn Computer Academy" band with a link to learncomputer.in. Verified in both
  locales and both themes.
- **Category index pages** (`/[category]`, `/bn/[category]`) — the "one structural gap"
  flagged in every prior session's notes. Consolidated the sidebar layout up one level, from
  `[category]/[slug]/layout.tsx` to `[category]/layout.tsx`, so one persistent sidebar now
  covers both the index page and every lesson under it (previously it only covered lessons).
  New `components/category-content.tsx`, reusing `getSidebarTree()`. Homepage subject cards
  now link to the index page instead of jumping straight to the first lesson (the previous
  stand-in). Initially a numbered single-column list; **changed to a card grid**
  (`sm:grid-cols-2 lg:grid-cols-3`, same visual language as the homepage subject picker) per
  user follow-up request, same session — screenshots showed the list read as an oversized
  accordion, not a landing page.
- **Mobile sidebar drawer** — sidebar was `hidden md:block` with no mobile equivalent. Added
  `components/mobile-sidebar.tsx` (server, fetches `getSidebarTree()` — free, deduped by the
  `cache()` added earlier) + `components/mobile-sidebar-drawer.tsx` (client: `@radix-ui/
  react-dialog`, already a dependency via the command palette). Reuses `SidebarNav` as-is
  inside the drawer rather than building a second nav — one accordion implementation, two
  presentations. Closes itself on route change via a `usePathname()` effect, since
  `SidebarNav`'s links are plain `next/link`s with no knowledge of the drawer. Sits in its
  own full-width bar above the content (`CategoryLayout`'s wrapper split into an outer block
  container + inner flex row) rather than inside `DocSidebar`'s flex row, which can't host a
  full-width mobile bar without squeezing the content column.

**Bugs found while building the category index pages**

1. **`generateStaticParams` crashed using the cookie-aware Supabase client** — `getCategories()`
   calls `createClient()` from `lib/supabase/server.ts`, which reads cookies; that throws
   outside a request context (`Route /[category] used cookies() inside generateStaticParams`).
   Exact same class of bug `getAllDocPaths()` was already built to avoid for the lesson
   route. Fixed the same way: added `getAllCategorySlugs()` using the plain anon
   `@supabase/supabase-js` client instead.
2. **Sidebar accordion regression, self-introduced by the layout consolidation** — moving the
   sidebar to a shared, non-remounting layout meant its "which section is open" state
   (`Accordion defaultValue`, computed once at mount) could go stale: landing on `/css`
   (whose pathname doesn't match any *lesson* path) computed no active category, and since
   the component never remounts on subsequent navigation within that subtree, it stayed
   wrong. Fixed by making the Accordion controlled (`value`/`onValueChange`) and syncing the
   open section reactively via a `useEffect` keyed on the pathname-derived active category,
   while still preserving whatever other sections the user manually opened.
3. Also added `getSidebarTree()` → wrapped in React's `cache()`, since the category layout
   and the category/lesson page both call it once per request now — dedupes the DB round
   trip within a single render pass rather than adding a bespoke caching layer.

**Findings worth remembering**

1. **A Suspense boundary's `loading.tsx` only wraps `page.tsx`, not a sibling `layout.tsx`
   in the same folder.** This is *the* lever for "persistent sidebar, skeleton only on the
   part that changes" — anything that should survive navigation without flashing belongs in
   `layout.tsx`, not inside the component the page renders.
2. **A layout that doesn't read the params it's nested under is free to be shared further up
   the tree.** `DocSidebar` never needed `category`/`slug`, so moving its hosting layout from
   `[category]/[slug]/` to `[category]/` cost nothing — the fix was almost entirely a file
   move, not new logic.
3. **Moving a component out of a remount boundary can silently invalidate assumptions baked
   into "runs once at mount" state** (the accordion `defaultValue` bug above). Anything using
   `defaultValue`/`useState(() => ...)` to seed state from a prop should be re-checked when
   the surrounding remount lifecycle changes, even if the component's own code didn't change.
4. **Iconify's `logos:*` collection ships true brand-color marks, not `currentColor`
   monochrome icons** — WordPress and OpenAI's logos are dark by brand guideline and
   disappear on a dark background. A white backing chip (not a theme-conditional class) is
   the correct fix, since the icon itself doesn't change with the site's theme.
5. Browser automation (Chrome DevTools MCP) had another run of transient screenshot
   timeouts/staleness this session (same pattern noted in session 9) — cross-checked via
   `location.href` through `javascript_tool` each time to confirm the app was actually
   fine before concluding a screenshot failure wasn't a real bug.
6. **`resize_window` didn't actually shrink the rendering viewport in this environment** —
   called it twice (390×800, then 420×850), `window.innerWidth` stayed 1920 both times, and
   screenshots kept coming back desktop-sized. Verified the mobile drawer instead via two
   independent, non-visual checks: (a) reading the live DOM to confirm the trigger bar and
   desktop `<nav>` carry opposite `md:hidden`/`md:block` classes, and (b) forcing that same
   toggle with a one-off `element.style.display` override via `javascript_tool`, then
   screenshotting the now-visible drawer opening and closing on navigation. Real mobile
   check (resize a real browser or device) is still worth doing before calling this closed.

**Failed / abandoned**

- Nothing abandoned. Both self-introduced regressions (params crash, accordion state) were
  caught by verification (typecheck + live navigation) within the same session, not left for
  later discovery.

**Next session — start here**

1. **Stage 5 (public site build) is now feature-complete** — category index pages, mobile
   drawer, persistent/independent-scroll sidebar, prev/next, homepage redesign all landed
   this session. Worth a real-device or real-browser-resize mobile pass before calling it
   fully signed off (see finding #6 above — this session's mobile verification was
   DOM-state-based, not a true narrow-viewport screenshot).
2. Try It Yourself (Stage 6) as its own dedicated session — new dependency (Sucrase for
   in-browser JSX), a `tryit` block UI, sandboxed iframes. Bigger scope, deliberately not
   folded into this session.
3. Admin panel (Stage 7) — explicitly **not** starting yet; user confirmed sticking to the
   roadmap order (Stage 6 before Stage 7) when asked directly this session.

---

## 2026-07-26 — Session 11: Stage 6 ISR + revalidation webhook (code-complete)

User asked "what's next", got the recommendation to stick to the roadmap and do the ISR
half of Stage 6 before Try It Yourself, then said to go ahead. Full detail in
`docs/DECISIONS.md` D-18 — this is the short version.

**Done**

- `lib/supabase/public.ts` — plain anon Supabase client (no `cookies()`). Every public read
  in `lib/content.ts` switched to it from the cookie-aware SSR client, which had been the
  only reason those functions couldn't run inside `unstable_cache` or `generateStaticParams`
  in the first place.
- `getDoc` tagged `doc:${path}`, `getSidebarTree` tagged `sidebar`, both via `unstable_cache`
  — this is the layer that actually makes revalidation possible; without it there's nothing
  for `revalidateTag` to invalidate.
- `app/api/revalidate/route.ts` — POST, secret-header auth, accepts a Supabase Database
  Webhook payload or a manual `{ tag, path }` body. Resolves the right tag(s) per table
  (`docs`/`doc_translations`/`categories`).
- **Real bug, not on the plan**: `app/layout.tsx` called `headers()` for `<html lang>`,
  which — because it's the ROOT layout, wrapping every route — forced the entire site into
  per-request SSR in production. Invisible in `next dev` (which doesn't distinguish static
  from dynamic the same way); caught by actually running `next build` for the first time in
  this project's history and reading its route table (`ƒ` on every route, expected `●`/`○`).
  Fixed by dropping `headers()` for a static `lang="en"` default corrected client-side via
  the same inline script that already prevents theme-flash. Deleted `proxy.ts` — its only
  job was feeding that now-unused header. Rebuilt: every doc/category page is now `●`
  (SSG), homepage `○` (static). This was the load-bearing fix; tag-based revalidation on a
  site that's fully dynamic anyway would have been a no-op wrapped around a bigger problem.
- Also fixed: `package.json`'s `build`/`start` scripts were missing `--webpack` (only `dev`
  had it, from session 3's unplugin-icons/Turbopack conflict). `next build` failed outright
  without it — never caught because a production build had never been run in this project
  before this session.
- **Verified against a real production build**, not `next dev`: set a doc's title directly
  in the DB via a throwaway script, confirmed the running server kept serving the old value
  (`x-nextjs-cache: HIT`), POSTed to `/api/revalidate` with the doc's tag, confirmed the
  page body picked up the new title on the next request. Reverted the test title afterward,
  deleted the throwaway scripts. The core mechanism is proven, in production, without a
  redeploy.

**Known limitation, not resolved**

`generateMetadata`'s `<title>`/meta output didn't pick up the same invalidation the page
body did — stayed on the old value across repeated `revalidateTag` and `revalidatePath`
calls, and a second full regeneration cycle, while the `<h1>` (page body, same underlying
`getDoc` call) updated correctly every time. Read Next 16.2.11's `unstable_cache`/
`revalidateTag`/route-module source directly trying to root-cause it; leading hypothesis is
that a `generateStaticParams`-prerendered route's metadata gets baked into the static HTML
shell on a path separate from the RSC body payload, and doesn't ride the same tag
invalidation — not conclusively confirmed. Logged as D-18/O-5 rather than either claiming
it's fixed or burning more time chasing Next.js internals with no clear stopping point.
Page *content* is unaffected; only the tab title / search snippet can lag one publish cycle.

**Not done — needs the user**

The actual Supabase Database Webhook (dashboard → Database → Webhooks) has to be created by
hand — no CLI/API credentials for this project's Supabase account were available in this
session (the CLI on this machine is authenticated to a *different* Supabase account
entirely, confirmed by `supabase projects list` not showing this project). Setup steps are
in D-18/O-6: table events on `docs`/`doc_translations`/`categories` → POST to
`/api/revalidate` → header `x-revalidate-secret: <REVALIDATE_SECRET value>`. Supabase's
default webhook payload shape is already what the route expects, no template needed.

**Findings worth remembering**

1. **A dynamic API (`headers()`/`cookies()`) used in the ROOT layout poisons every route in
   the app**, not just the component that calls it — this is a much bigger blast radius
   than the same call in a leaf page, and `next dev` won't show you it happened. Any
   "why is my ISR/SSG not working" investigation should check the root layout first.
   `next build`'s route table (`○`/`●`/`ƒ`) is the actual source of truth, not assumptions.
   Deployed to Vercel, this bug would have quietly meant every crawler hit was hitting
   Supabase — the exact failure mode CLAUDE.md §3.3 exists to prevent.
2. **`unstable_cache` can be created inline, per-call, with dynamic tags** — `unstable_cache(fn,
   [key, ...args], { tags: [dynamicTag] })()`, called fresh every invocation — this is the
   documented pattern for per-argument tags (e.g. `doc:${path}`), not a misuse; caching is
   keyed by `keyParts`, not by the wrapper's identity.
3. **`revalidateTag(tag, 'max')` is not "revalidate immediately with no periodic expiry"** —
   reading Next's own source, a *string* profile like `'max'` only sets `pendingRevalidatedTags`
   without setting `pathWasRevalidated`, which behaves like stale-while-revalidate for the
   *first* subsequent hit. `revalidateTag(tag, { expire: 0 })` is what actually corresponds
   to "on-demand, regenerate now." The deprecation warning for the old single-argument form
   pushes toward `'max'`, which reads as "the new correct default" but isn't the same thing
   as the old (deprecated but immediate) single-argument behavior.
4. **Never trust a rebuild as a clean test of a caching bug** — `unstable_cache`'s default
   revalidate window is `CACHE_ONE_YEAR_SECONDS`, and Next reuses `.next/cache` across
   builds by default, so a second `next build` can silently bake in stale data cached by the
   *first* build rather than re-fetching. `rm -rf .next/cache` before any build used as a
   cache-behavior test, or the "before" state is contaminated by leftover cache from a
   previous run — this cost real time during this session's testing.
5. A background `next start` process left listening on a port from an earlier test survives
   `pkill -f "next-server"`/`pkill -f "next start"` (pattern didn't match how the process
   shows up), silently serving stale build output to every subsequent curl and making a
   fixed bug look unfixed. `netstat -ano | grep :<port>` + `taskkill //PID <pid> //F` to
   confirm the port is actually free before trusting a "clean" test run.

**Failed / abandoned**

- Did not resolve the `generateMetadata` staleness lag (see above) — logged as O-5 rather
  than abandoned outright; worth revisiting with a Next.js version bump or upstream issue
  search before Stage 7 makes it user-visible.
- Did not set up the real Supabase Database Webhook — genuinely blocked on dashboard access
  this session doesn't have, not a scope decision.

**Next session — start here**

1. User needs to create the Supabase Database Webhook (D-18/O-6) before Stage 6's
   revalidation is actually live in production — everything on the code side is done and
   verified, this is the one remaining manual step.
2. Try It Yourself — the other half of Stage 6, still unstarted, still its own session.
3. Worth a quick Next.js changelog/issue search for the `generateMetadata` staleness
   quirk (O-5) before it becomes user-visible via the admin panel's publish flow.

---

## 2026-07-26 — Session 12: Try It Yourself built (Stage 6, second half)

Full decision writeup in `docs/DECISIONS.md` D-19 — this is the short version.

**Done**

- `components/blocks/try-it.tsx` — the editor + preview UI. Tabs per file present in the
  block's `files` (HTML/CSS/JS for web mode, JSX/CSS for react mode), Run/Reset buttons,
  sandboxed `<iframe sandbox="allow-scripts">` (no `allow-same-origin` — opaque origin,
  correct for running arbitrary user code per D-04), runtime errors relayed back via
  `postMessage` and shown in an error panel.
- `lib/tryit.ts` — pure srcDoc builders. Web mode: plain template, html/css/js inlined with
  a try/catch + `window.onerror` wired to the postMessage relay. React mode: Sucrase
  (`transforms:['jsx']`) compiles the block's JSX to `React.createElement` calls, injected
  into a doc that loads React via an import map pointing at `esm.sh` (React's own
  officially-documented no-build-tool pattern) since **React 19 no longer ships a UMD
  build** to self-host the old way.
- `components/blocks/try-it-lazy.tsx` + a `case 'tryit'` in `block-renderer.tsx` — wires it
  into the content pipeline. Code-split so CodeMirror-successor weight doesn't hit every
  lesson page, only ones that use it.
- **Verified live**, not just built: inserted temporary test blocks (web-mode counter,
  react-mode counter, a deliberate `thisWillThrow()`) into a real doc, confirmed in-browser
  — both counters actually increment on click (not just initial render), the error panel
  shows "thisWillThrow is not defined" correctly. Reverted the test doc back to its
  original content afterward.

**Two real bugs found and fixed, not on the original plan** — full detail in D-19:

1. **CodeMirror 6 (named in `docs/UI.md`) doesn't work in this stack.**
   `@uiw/react-codemirror`'s outer shell mounts but its `EditorView` never initializes — no
   editor, no error, anywhere. Took roughly 2 hours to isolate via bisection (trivial stub
   vs real component; bare CodeMirror with zero props/extensions still failed). Replaced
   with a plain `<textarea>` (monospace, manual Tab-key indent) — not a real loss, W3Schools'
   own original Tryit Editor used a textarea too. Package uninstalled.
2. **`next/dynamic(fn, { ssr: false })` never resolves on a `generateStaticParams` route in
   Next.js 16.2.11 (webpack)** — the loading fallback shows forever, zero console/server
   errors, reproducible in dev and a real `next build && next start`. This was the actual
   root cause of bug #1 looking like a CodeMirror problem for most of the investigation —
   removing only `ssr: false` (keeping everything else, including the real heavy
   component) fixed it instantly. Affects any *future* lazy-loaded client widget on a doc
   page, not just this one — the workaround (drop the flag; the component just needs no
   server-unsafe code outside effects/handlers) is documented in `try-it-lazy.tsx` and
   D-19 so it doesn't need re-discovering.

**Findings worth remembering**

1. **A mid-investigation revert can silently invalidate everything tested after it.**
   While isolating bug #2, `try-it-lazy.tsx` was reverted to its original `ssr:false` state
   to test an unrelated production-build question, and never restored — every bisection
   test run after that point (CodeMirror-only, bare CodeMirror, plain textarea) was
   actually re-testing the *already-known-broken* `ssr:false` path, not the thing being
   isolated. This pointed suspicion at CodeMirror for a long stretch before the mistake was
   caught by rereading the file's actual current content instead of trusting memory of
   what it should contain. Lesson: when a bisection result contradicts a previous one,
   re-read the file before doubting the test.
2. **A killed dev-server process on Windows can leave `.next` file-locked for a few
   seconds** — `rm -rf .next` right after `taskkill` silently left `.next/dev` behind
   (`rm: cannot remove '.next/dev': Directory not empty`), producing a "clean" rebuild that
   wasn't. A short sleep between kill and delete, plus checking `ls .next` actually fails
   before trusting a wipe, avoided repeating this.
3. **`next/dynamic`'s loader must stay a simple `() => import(...)` expression.** Wrapping
   it with extra statements (even just a `console.log` before the `import()` call) for
   debugging purposes risked breaking Next's compile-time static analysis of that pattern —
   reverted the debug wrapper once this became a live concern, rather than trusting output
   from an instrumented version of the exact code path being debugged.
4. **`next/dynamic`'s `loading` fallback can render successfully forever while the actual
   import factory silently never resolves** — no exception, no rejected promise visible
   anywhere. The only way this surfaced was checking Network tab requests for the expected
   chunk file by name and noticing it was never fetched at all (later, once it *was* being
   fetched, checking whether the DOM the loaded module actually produced matched
   expectations, not just whether the request succeeded).

**Failed / abandoned**

- CodeMirror 6 as originally speced in `docs/UI.md` — not abandoned lightly, but after
  thorough isolation showing it's a genuine library/React-19 incompatibility, not a mistake
  in this project's usage of it. Textarea is the shipped replacement; revisiting CodeMirror
  is future work, not blocking.

**Next session — start here**

1. User still needs to create the Supabase Database Webhook (D-18/O-6) — Stage 6 is fully
   code-complete on both halves now (ISR + Try It), this is the one manual step left.
2. Admin panel (Stage 7) is next per the roadmap — note for whoever builds it: its code
   block editor was also speced around CodeMirror 6 (`docs/CONTENT-MODEL.md`) and will hit
   the same wall; plan for a textarea-based editor there too unless a React-19-compatible
   CodeMirror version is confirmed working first, in isolation.
3. `generateMetadata` staleness (D-18/O-5) still unresolved — worth a Next.js version
   check before the admin panel's publish flow makes it user-visible.

---

## 2026-07-25 — Session 9: Bengali i18n + Intro to Programming + command palette

Two new user requests in one turn: a new "Intro to Programming" section, and a full
Bengali translation of the entire site. Both are big enough that the session opened with
clarifying questions (see D-16) before writing code — answers: `/bn/` path prefix, one
category translated at a time with review checkpoints, and lesson prose + UI chrome + code
comments all in scope (syntax itself stays English).

**Done**

- **Schema** (`supabase/migrations/002-i18n.sql`, not yet applied — needs the user to run
  it): `doc_translations` table (English stays in `docs`, untouched), `categories.title_bn`,
  new `programming` category row (sort_order 8).
- **Routing**: `app/bn/` route tree mirrors `app/` (literal folder split, not a `[locale]`
  segment — simpler for exactly 2 locales with one unprefixed). Shared logic via
  `components/home-content.tsx` and `components/lesson-content.tsx` so English and Bengali
  routes aren't two independent copies of the same page.
- **`proxy.ts`** (Next.js renamed `middleware.ts` → `proxy.ts` as of this version; caught
  the deprecation warning and migrated rather than leaving it on the old convention) sets
  an `x-locale` request header so the root layout can set the correct `<html lang>` — it
  can't read dynamic route params directly since `/bn` is a folder split, not a segment.
- **i18n string dictionary** (`lib/i18n.ts`) for UI chrome — nav, buttons, footer, the
  "not translated yet" banner. Lesson content translations live in `doc_translations`, not
  here; this file is chrome-only on purpose.
- **Partial-rollout fallback, built in from the start**: `getDoc(path, 'bn')` returns
  English content + `isTranslated: false` when no translation exists yet, rather than
  404ing — a missing translation is the expected common case for most of the rollout, not
  an error. `getTranslatedDocPaths()` (used by `/bn`'s `generateStaticParams`) only
  pre-builds pages that already have a translation.
- **Command palette** (⌘K), user's mid-session addition, referencing kbar's UX — built with
  `cmdk` (already the decided library in `docs/UI.md`, not kbar itself) + Radix Dialog +
  a Server Action calling the existing Postgres full-text `searchDocs()`. Lazy-loaded via
  `next/dynamic` so it doesn't add to every page's initial JS. **Verified working
  end-to-end live**: typed "align", got "CSS Align" back from a real database query.
- **Intro to Programming content — written, not yet inserted** (blocked on the migration):
  `scripts/create-programming-section.mjs` contains all 19 lessons as structured block
  data — Variables, Constants, Data Types, Type Casting, Operators, Comments, If
  Statements, Loops, Arrays, Strings, Functions, Recursion, Scope, Input/Output, Bits and
  Bytes, Binary Numbers, Hexadecimal Numbers, Boolean Algebra, plus an intro. Entirely
  original writing — see D-17 for why this wasn't scraped from the source the user named.
- **Real regression found and fixed before it shipped**: `getDoc`'s category join
  explicitly selected `title_bn`, a column that doesn't exist until the migration runs —
  this silently broke **every** English lesson page too (not just Bengali ones), since the
  query failed and the error was swallowed into a plain `notFound()`. Caught by testing
  `/css/align` again after the i18n changes and seeing a 404 on a page that worked minutes
  earlier — traced it directly against the DB rather than guessing. Fixed by dropping the
  unused column from that query.
- Also hardened `getSidebarTree` and `getTranslatedDocPaths` the same way — any
  `doc_translations` failure degrades to "no Bengali data available yet," never a crash.
- Fixed a real (if smaller) bug found via screenshot: the language-switch button showed
  "বাংলা" while already on the Bengali page — read `t(otherLocale)` where it should have
  read `t(locale)`, showing the wrong direction's label.

**Findings worth remembering**

1. **A query that references a not-yet-migrated column breaks everything selecting that
   row, not just the new feature.** `title_bn` was meant to affect only Bengali rendering,
   but including it in `getDoc`'s always-run category join broke English too, silently
   (swallowed error → `notFound()`). New optional columns should not be selected in
   shared/hot-path queries until they're confirmed to exist, or the code needs a fallback
   that doesn't happen to look like a 404.
2. **Next.js renamed `middleware.ts` to `proxy.ts`** in this version (deprecation warning,
   not yet a hard break). Migrated rather than leaving the deprecated convention in a
   fresh project.
3. **A TypeScript narrowing limitation with try/catch reassignment** — `let x = null; try
   { x = ... } catch { x = null }; if (!x) return ...; return {...x}` doesn't narrow `x`
   cleanly after the guard, because the assignment happened inside a try block. Extracting
   the try/catch into a small helper function that *returns* the value (so the caller gets
   a plain `const`) sidesteps the limitation entirely and reads better besides.
4. **Chrome DevTools/CDP had a run of transient screenshot timeouts** mid-session,
   unrelated to the app — waiting a few seconds and retrying resolved every instance. Two
   separate real UI bugs (language switcher direction, this session's earlier duplicate
   anchors) were caught by *not* giving up on visual verification when the tool got flaky.

**Failed / abandoned**

- Nothing abandoned. Every bug found this session (regression, hardening gaps, switcher
  direction) was caught and fixed within the same session, not deferred.

**Update, same session — migration applied, content live, full category translated**

User ran the migration shortly after this session's summary was posted. Immediately:
- `node scripts/create-programming-section.mjs` — all 19 English lessons inserted and
  verified live at `/programming/*`.
- Bengali pilot written and inserted (`scripts/translate-programming-pilot.mjs`):
  `intro`, `variables`, `data-types` — the first three lessons a student reads. Verified
  live at `/bn/programming/*`, screenshotted: translated titles sit correctly in the
  sidebar alongside the 16 still-English ones, in the right sort order, no rendering
  issues. Translation rules applied: prose translated, code blocks byte-identical to
  English, comments translated only when descriptive (not when just echoing a literal
  output value like `// 0` or `// "apple"`).
- **User approved the pilot** and gave one standing correction: West Bengal/Indian Bengali
  vocabulary, not Bangladeshi (জল not পানি). Saved as a memory file
  (`bengali_translation_dialect.md`) — this needs to survive far past this session, into
  every future translation batch.
- User then said "continue, do all" — translated the remaining 16 lessons in the same
  session (`scripts/translate-programming-rest.mjs`), all inserted and verified.
  **The Programming category is now the first to reach full bilingual parity** — zero
  fallback banners remain under `/bn/programming/*`.
- **Caught my own translation bug during a routine visual spot-check**, not from user
  feedback: the Arithmetic Operators table had its header translated but the row content
  ("Addition", "Subtraction", etc.) was left in English by mistake — inconsistent with
  the Comparison/Logical tables in the same lesson, which were done correctly. Fixed with
  a targeted patch to that one table rather than re-running the whole batch. Worth noting
  the failure mode: spreading `...en.block` and only overriding `header` silently keeps
  the old `rows` — an easy mistake to repeat in future translation batches, so watch for
  it specifically when a table needs its row *labels* (not just headers) translated.
  English (untranslated syntax, per the user's own note that syntax can't be translated),
  inline `<code>` spans inside sentences left as-is, anchors identical between languages
  so deep links and the "On this page" TOC scroll-to work the same in both.
- **Now waiting on the user's read of these 3 lessons for tone/quality** — the explicit
  checkpoint from D-16, not a technical blocker. Once approved: the remaining 16 Programming
  lessons, then the user picks the next category.

---

## 2026-07-25 — Session 8: sidebar accordion, real branding, wider layout, real bug fix

User feedback on session 7's build, addressed in order:

**Done**

- **Duplicate heading-anchor bug — real, not cosmetic.** React console errors
  (`key-characteristics`, `examples`, `types` colliding) traced to lessons with repeated
  subheading text (e.g. "Key Characteristics" under every era in
  `basics/computer-fundamentals`'s 16-section page) — the extractor's `slugify()` had no
  per-document dedup, so identical text produced identical anchors. Affected 3 of 131 docs
  (`basics/computer-fundamentals`, `javascript/control-flow`, `react/introduction`), 15
  anchors total. **Did not re-run `extract-docs.mjs`** — that regenerates blocks from the
  raw Jekyll source and would have wiped every Cloudinary URL from the Stage 4 migration.
  Instead wrote a one-off script operating on the *current* DB content: same dedup
  algorithm, applied to already-migrated `blocks`/`toc`, nothing else touched. Fixed the
  extractor too (for correctness on any future re-extraction) but the live fix came from
  the surgical script.
- **Sidebar rebuilt as an accordion.** All 7 categories were rendering fully expanded —
  36 HTML lessons visible at once with no way to collapse. Added `@radix-ui/react-accordion`
  (matches the shadcn pattern already used for `Button`), split `DocSidebar` into a server
  component (data fetch) + `SidebarNav` client component (interactive accordion), reused
  the homepage's brand icons per category. The category containing the current page
  defaults open; others closed but reachable.
- **Real branding.** User supplied the actual LCA logo/favicon files (local paths, not in
  the repo). Processed with `sharp`: `app/icon.png` (512px, Next's native favicon
  convention — no hand-built `.ico`), `app/apple-icon.png` (180px), `public/logo-icon.png`
  (64px header icon). **Did not use the full wordmark PNG** — its "LEARN COMPUTER ACADEMY"
  text is baked into black pixels, which would be invisible in dark mode, and CSS `invert()`
  would also wreck the orange badge alongside the text. Used the icon badge (no baked text)
  + real DOM text (`text-foreground`, adapts to theme automatically) instead.
- **Wider, flexible lesson-page layout.** Removed the `max-w-6xl` (1152px) cap entirely —
  sidebar and TOC stay fixed-width, the center content column (`flex-1`) now absorbs all
  remaining viewport width. Mobile unaffected (sidebar/TOC already hidden below md/xl
  breakpoints, this only changes what happens on larger screens).
- **Homepage overhaul** — user called the first pass "too bland." Added: a stats badge
  ("131 free lessons, 7 subjects" — computed from live data, not hardcoded), a decorative
  static code-editor mockup in the hero (not interactive — that's Try It Yourself's job,
  Stage 6), a 3-column features section (runnable examples / beginner friendly / free), a
  "Browse subjects" anchor-link secondary CTA, bigger/bolder subject cards with hover lift.
  Extracted the category→icon map into `lib/category-icons.tsx` so the sidebar and
  homepage share one source instead of two copies.
- Fetched https://designrevision.com/blog/best-shadcn-templates for pattern reference
  (collapsible sidebar sections, nested items, mobile drawer) before building — confirmed
  the accordion direction rather than inventing it from scratch.

**Findings worth remembering**

1. **Console errors from a stale browser tab looked identical to a live bug.** After
   fixing the duplicate-anchor issue in the DB, the dev server terminal kept relaying
   `[browser] Encountered two children with the same key` from an already-open tab that
   hadn't hard-reloaded since before the fix. Verified directly against the DB (0
   duplicates) before spending more time chasing a bug that no longer existed — the
   lesson: when a fix "doesn't seem to work" after confirming success, check whether
   you're looking at stale client state before re-deriving the server-side logic.
2. **A full wordmark logo with baked-in text is theme-hostile.** Any raster asset with
   dark text baked into transparent PNG pixels can't adapt to dark mode without either a
   second asset or accepting a hue-wrecking `invert()`. Icon-only image + real text is the
   general fix, not specific to this logo.

**Next session — start here**

1. Get explicit sign-off before scaling to all 131 lessons.
2. Mobile sidebar is still just hidden, not a drawer — worth a pass if the user wants the
   full shadcn-sidebar-template pattern, not just desktop polish.
3. Category index pages (`/[category]`) — still the one structural gap.

---

## 2026-07-25 — Session 7: Stage 5 build — home + one lesson page, design polish

**Done**

- Built the actual site shell: `app/layout.tsx` (theme-flash-prevention inline script,
  header, footer), `components/site-header.tsx`, `components/site-footer.tsx`,
  `components/doc-sidebar.tsx` (persistent, data-driven, replaces the old site's 4
  near-duplicate sidebar includes per the repo-layout plan), `components/blocks/
  block-renderer.tsx` (async server component, switches on block type: richtext, heading,
  code via Shiki, image via `next/image` + custom Cloudinary loader, `loop` via
  `<video autoplay muted loop playsinline>`, table).
- `app/[category]/[slug]/page.tsx` — the one dynamic route that will eventually serve all
  131 lessons. `generateStaticParams()` pre-renders every known path at build time (⚠️
  content-in-server-HTML non-negotiable, never SSR). `app/page.tsx` — homepage with a
  category grid.
- `lib/shiki.ts` (singleton highlighter, avoids re-instantiating the WASM highlighter per
  code block), `lib/cloudinary.ts` (URL builder + `next/image` custom loader).
- Added `getSidebarTree()` to `lib/content.ts` — the sidebar needs every category with its
  docs in one query, not fetched per-category.
- **Design polish**, prompted mid-session by the user supplying the real LCA logo/favicon
  and asking for a more professional feel: processed the logo (8588×1498 source down to a
  64px header icon + app icon/apple-icon via Next's `app/icon.png` convention — no
  hand-built `.ico`), extracted the brand orange and computed its exact OKLCH value,
  verified WCAG AA contrast mathematically (not eyeballed) before committing to it as the
  theme's `--primary` in both light and dark mode, added real brand icons (`logos:css-3`,
  `logos:html-5`, etc. via `unplugin-icons`) replacing generic ones on the homepage, added
  a shadcn-pattern `Button` component (hand-written, not `npx shadcn add` — that needs a
  TTY, doesn't work in this environment) since buttons are a genuine cross-site need, not
  speculative.
- Removed the unused create-next-app scaffold SVGs and the old default favicon — nothing
  referenced them.

**Findings worth remembering**

1. **`next/image`'s `loader` prop cannot be a plain function passed from a Server
   Component** — "Functions cannot be passed directly to Client Components" at runtime,
   not a type error, so it wasn't caught by `tsc`. Fixed by wiring the loader through
   `next.config.ts`'s `images.loaderFile` instead (Next imports it directly, no prop
   serialization needed) — also the documented pattern, not a workaround.
2. **A global custom image loader conflicts with local `public/` assets.** Once
   `loaderFile` is set, *every* `next/image` call routes through it — including the header
   logo, which isn't a Cloudinary asset. Solution: plain `<img>` for local static assets,
   custom loader only applies where it's actually pointed (Cloudinary `publicId`s). Two
   different asset sources need two different tags, not one loader trying to handle both.
3. **`generateStaticParams` runs at build time with no HTTP request** — the cookie-aware
   Supabase SSR client throws if used there. Fixed by giving `getAllDocPaths()` (the one
   function that runs in that context) a plain `@supabase/supabase-js` client instead of
   the cookie-aware one. The read is public anyway (RLS already allows anon reads of
   published docs), so this isn't a workaround, it's the correct client for a context that
   was never going to have cookies.
4. **Real bug, not a React bug**: `center-align.gif` broke as an autoplaying video —
   `duration: null`, wouldn't play even in Chrome's own native video viewer (checked
   before assuming the bug was in my code). Root cause: it's a **single-frame GIF**
   (`sharp` metadata: `pages: 1`), not an animation — ffmpeg can't produce a meaningful
   video from one frame. `migrate-images.mjs` was routing every `.gif` extension through
   the video pipeline unconditionally. Fixed with a `pages > 1` gate; re-verified the
   other 9 GIFs are genuine multi-frame animations (7 and 8 frames for the two smallest)
   before trusting them.
5. **Shiki's dual-theme output needs one CSS rule to actually switch themes.** It emits
   both light and dark colors as CSS custom properties on every span and defaults to the
   light one — without `.dark .shiki { color: var(--shiki-dark) !important; ... }`, code
   blocks silently stay light-themed even when the rest of the page is dark. Caught by
   actually toggling dark mode in a live browser check, not by reading the Shiki output.
6. **Brand orange fails WCAG AA on white at the logo's own lightness** (2.35:1 against a
   4.5:1 requirement) — computed exactly via OKLCH→linear-sRGB→relative-luminance, not
   eyeballed. Same hue/chroma, darkened to L=0.57 for light-mode text use (4.72:1), kept at
   the logo's native L=0.75 for dark mode (8.45:1, no compromise needed there). Also means
   solid buttons using this color as a fill need **dark** text in both themes, not the
   usual light-on-accent pattern — this orange doesn't clear AA against white text at
   either lightness value tested.
7. **`unplugin-icons`' JSX/React compiler mode needs `@svgr/core` as a real dependency**,
   not just the plugin itself — didn't surface until a `~icons/*` import was actually used
   for the first time this session (config was wired up in session 3, unused until now).

**Failed / abandoned**

- Dev server needed two full clean restarts (`rm -rf .next`, kill stray node processes)
  during this session — accumulated config changes (`next.config.ts` edited while the
  server was running) left Next's dev cache in a state throwing "Unexpected end of JSON
  input" on its own manifest files. Not an app bug; a clean restart resolved it both times.
  Worth remembering: after any `next.config.ts` edit, restart clean rather than trust hot
  reload.

**Next session — start here**

1. Get the user's actual sign-off on what's built (not just "I think it looks fine" —
   `docs/UI.md` calls for explicit confirmation before scaling to 131 pages).
2. Build `/[category]` index pages — the one structural gap; homepage cards currently
   route around it by linking straight to each category's first lesson.
3. Screens 3–4 from `docs/UI.md` (Try It Yourself, command palette) — deferred on purpose,
   not forgotten.

---

## 2026-07-25 — Session 6: full image + GIF migration, Stage 4 complete

**Done**

- Ran `scripts/audit-images.mjs` (fresh, loop-normalized path resolution — the earlier
  157 MB-orphan bug from session 2 doesn't get to happen twice). Result: 191 referenced
  (98.6 MB: 139 jpg, 42 png, 10 gif), 198 orphaned (27.5 MB), 11 "broken refs" that turned
  out to be false positives — W3Schools-style placeholder filenames (`img_girl.jpg`,
  `smiley.gif`) used inside code examples teaching HTML syntax, plus one pre-existing
  external hotlink to an unrelated Cloudinary account. Numbers cross-checked against the
  session-2 baseline (98 MB / 28 MB) before trusting them.
- **Asked the user how to handle the 7 large color-theory GIFs** (51 MB combined,
  `black-color.gif` alone 16.2 MB) before writing any conversion code — "convert to MP4"
  wasn't just a format change, it meant swapping `<img>` for `<video autoplay muted loop
  playsinline>`, a real content-model decision. User chose full conversion. Recorded as D-15.
- Added a `loop` block type (`lib/types.ts`, `docs/CONTENT-MODEL.md`) — same shape as
  `image`, renders as an autoplay video. Kept distinct from the existing `video` type
  (real player, title, controls) on purpose.
- Wrote `scripts/migrate-images.mjs`: rasters → WebP q80/max 1600px via `sharp` →
  Cloudinary; GIFs → MP4 via `ffmpeg` → Cloudinary video. Verified both conversion paths in
  isolation before running the full batch (a 2.98 MB test GIF came out at 0.24 MB, 92%
  reduction — matched what shipped for real). Ran the full 191-file batch in the
  background; 0 failures.
- **Found a second real gap while verifying, same shape as the PDF-links-in-tables bug from
  session 5**: the rewrite pass only scanned `<img src>`, but 7 `design/` lessons pair a
  thumbnail `<img>` with a separate `<a href download>` "download full size" link — same
  two-link-per-resource pattern already seen with PDFs, just missed for images because it
  didn't occur to check for it a second time. Caught by grepping the DB for old-path
  residue after the first pass instead of trusting the run's own summary line. One more
  edge case found the same way: a single `<iframe src="....jpg">` (`photoshop/shortcut-keys`,
  using an iframe purely for scroll behavior on a very tall image). Extended
  `rewriteImgTags` to cover `a[href]` and `iframe[src]`, added a `--relink-only` flag so
  the fix could be applied without re-uploading all 191 already-live files, re-ran. Zero
  residual old-path references confirmed by direct query.
- Live-verified a sample of both output types via `curl -I`: WebP image 200, MP4 video 200
  with a byte size matching the conversion log.

**Findings worth remembering**

1. **A pattern found once should be checked for everywhere, not just where it was found.**
   The `<img>` + `<a href download>` pairing was already known from the PDF pass (session
   5) but the image migration script still only checked `<img>` — the same shape of bug
   recurred because the lesson from the first instance wasn't generalized into the second
   script. Both scripts now share the "check img, a[href], AND iframe[src]" checklist,
   written down here so a future asset-type migration doesn't relearn it a third time.
2. **`aria-label="Complementary"` appearing on the triadic and tetradic diagrams is a
   pre-existing content bug**, not something this session introduced — confirmed by
   checking the raw Jekyll source, where all four color-scheme images in that section
   already shared the same (wrong) `alt="Complementary"`. Left as-is; not this migration's
   job to silently correct authored content, only to carry it forward faithfully. Worth a
   line in a future content-QA pass.
3. **Cheerio's `$.root().html()` re-wraps fragment content in `<html><head></head><body>`**
   even when the input was a bare fragment. `$('body').html()` is the correct call to get
   back just the modified fragment. Caught by a 30-second isolated test before it could
   corrupt 131 docs' worth of richtext HTML.
4. Reused the "verify by direct query, not by trusting the script's own summary counter"
   habit from the PDF session — the "11 links rewritten" undercount taught that lesson;
   this session applied it proactively instead of after the fact.

**Failed / abandoned**

- Nothing failed outright. Both gaps found this session (download links, iframe) were
  caught by verification before being reported as done, not discovered later as bugs.

**Next session — start here**

Stage 5, public site build. Layout + `DocSidebar` + home page first, then **one lesson page
for design sign-off** before building all 131 — `docs/UI.md` is explicit that this approval
gate comes before scale, not after.

---

## 2026-07-25 — Session 5: Cloudflare R2 + full PDF migration

**Done**

- Resolved D-14: Cloudflare R2 for any file ≥10 MB (Cloudinary's free-tier cap, confirmed to
  apply to images and raw files both). Full reasoning in `docs/DECISIONS.md` D-14.
- Set up R2 via wrangler (already logged in, account `learncomputerseo@gmail.com`): created
  bucket `lca-docs-files`, enabled its public `pub-xxxx.r2.dev` URL. R2 activation itself
  (one-time, dashboard-gated, ties to ToS acceptance) and the S3-compatible API token
  (wrangler's OAuth session can't generate these) had to come from the user.
- Wrote `lib/storage.ts` — router (`pickBackend`, ≥10MB → r2) plus upload helpers for both
  backends. `npx tsc --noEmit` clean.
- Wrote `scripts/migrate-pdfs.mjs` — walks every PDF in the Jekyll source (18 found, 0
  orphaned), uploads via the correct backend, rewrites every matching `<a href>` in Supabase.
- **Found and fixed a real Stage 3 bug while doing this**: the table-block extractor in
  `extract-docs.mjs` only kept `$(td).text()` per cell, silently discarding any `<a>`/`<img>`
  inside — 9 `design/` lessons use tables as resource/download lists (thumbnail + link per
  row), so this was quietly deleting download buttons and thumbnails from the DB, not just
  losing the specific PDF links this session set out to fix. Changed cells to keep HTML
  (`$(td).html()`), consistent with how `richtext`/`callout` already work. Re-ran
  `extract-docs.mjs --write` — all 131 docs re-written with the fix, classification counts
  unchanged (64/52/15/0, as expected — same content, richer capture).
- Ran `migrate-pdfs.mjs` for real: 18/18 PDFs uploaded (16 → Cloudinary raw, 2 → R2 —
  `designer-guide-2.pdf` 21.4 MB, `designer-guide-4.pdf` 26.5 MB, both uploaded uncompressed
  per the standing rule that compression is a content call, not automatic). 6 lessons
  touched, all 26 `<a href>` occurrences rewritten and confirmed zero remaining
  old-path references.
- Verified two representative uploads live via `curl -I`: R2 file returns 200 with
  `Content-Length: 27783581` (matches 26.5 MB), Cloudinary raw file returns 200 with the
  right size too. Not just "the API call didn't error" — actually fetched.

**Findings worth remembering**

1. **Cloudinary's 10 MB free-tier cap applies to images too, not just raw/PDF files.** Was
   initially assumed images had more headroom; checked and they don't. This is why the
   size-based router has to cover both, not just PDFs.
2. **A regex `.test()` immediately followed by `.replace()` on the same content, called once
   per distinct old-path across an 18-entry loop, undercounts when multiple links live in one
   block.** Not a data-correctness bug (verified separately: 0 unrewritten links remained)
   — just a misleading log line ("11 links rewritten" when the real count was 26, since the
   counter incremented per *block/cell touched*, not per link). Caught by cross-checking
   the reported number against an independent grep-based count before trusting it.
3. **R2 needs one dashboard step no CLI can do**: account-level R2 activation is gated
   behind Cloudflare's own ToS acceptance flow. `wrangler r2 bucket create` fails with a
   clear "please enable R2 through the Cloudflare Dashboard" error until that happens —
   good, unambiguous failure mode, not a silent one.
4. **R2's S3-compatible API credentials are a different credential type than wrangler's
   OAuth login.** Even fully authenticated, wrangler cannot generate an Access Key
   ID/Secret pair — those come from R2 → Manage R2 API Tokens in the dashboard,
   specifically because they're consumed by S3-compatible clients (`@aws-sdk/client-s3`),
   not Cloudflare's own API.
5. **Kept R2 fully decoupled from the live domain's DNS.** Used the default `r2.dev` public
   URL instead of a custom domain — a custom domain would require proxying
   `learncomputer.in` through Cloudflare, which the user explicitly didn't want given the
   site has nothing to do with Cloudflare otherwise.

**Failed / abandoned**

- Nothing failed outright. The table-extraction bug was caught *during* this session's work
  (not a regression introduced by it) — worth being honest that Stage 3's "done" from
  session 4 was incomplete in a way that wasn't visible until PDF links needed rewriting and
  turned out not to exist in the DB at all.

**Next session — start here**

1. Stage 4, image half: prune 28.1 MB of orphans → convert ~98 MB to WebP q80/1600px →
   upload via `lib/storage.ts` → emit `image-map.json`.
2. Rewrite pass, two surfaces (same shape as the PDF fix): `image` blocks' `_src` field, and
   raw `<img src>` sitting inside richtext/table-cell HTML.
3. Do not start Stage 5 (public site) until this lands — same reasoning as before, now
   doubly confirmed by how much the table-cell HTML fix mattered.

---

## 2026-07-25 — Session 4: schema applied, Stage 3 written for real

**Done**

- **Fixed `supabase/schema.sql`**: `create function auth.is_admin()` failed with `permission denied for schema auth` — Supabase's SQL editor role has no `CREATE` privilege on the `auth` schema itself (GoTrue-managed, locked down even from the SQL editor's role). Moved the helper to `public.is_admin()`, updated all 6 RLS policies to match. Plain `UPDATE`/`SELECT` on `auth.users` is unaffected — only `CREATE` inside that schema is blocked.
- User ran the corrected schema. Verified via a throwaway script (deleted after use): 7 categories seeded, 0 docs rows, RLS confirmed working (anon key reads 0 leads without erroring — proof the policy exists and is enforced, not just that the table is empty), `db_size()` returns 10.5 MB.
- User created the admin user (`learncomputerseo@gmail.com`) in the Supabase Auth dashboard and ran the `app_metadata` update. **Password was shared in chat — explicitly declined to store it anywhere (file or memory).** The app never needs it; only the `role: admin` JWT claim matters, and that's already set.
- Extended `scripts/extract-docs.mjs` with a `--write` flag: looks up category IDs, builds full doc rows (blocks, toc, sort_order per-category counter, meta_title from raw frontmatter), upserts in batches of 25 keyed on `path` (idempotent — safe to re-run).
- Ran it. **131 docs written to Supabase**, split exactly as expected across all 7 categories.
- Verified against `urls-before.txt`: all 140 baseline URLs resolve to something (131 rows + 1 redirect + 8 standalone pages not in scope for this table). Non-negotiable §3.2 upheld for the extraction's part.
- Ran the residue grep from `MIGRATION-PLAN.md` Stage 3 verification (`{%`, `{{`, `col-md-`, `class="loader"`) against every block in the DB. One hit, traced to `react/introduction`'s code sample — it's `style={{ padding: ... }}`, real JSX, not Liquid. No actual leftovers.

**Findings worth remembering**

1. **`auth` schema CREATE is locked in Supabase's SQL editor, but table writes aren't.** If a future migration needs another `auth.*` function, expect the same error — put it in `public` and reference `auth.jwt()`/`auth.uid()` from there instead. Direct `UPDATE`/`SELECT` against `auth.users` works fine.
2. **Never store a user's login password**, even when they offer it and even in a git-ignored file. It's not needed by any code path here — only the JWT `app_metadata.role` claim is. Recommended a password manager instead.
3. **`sort_order` is currently just file-scan order** — not the deliberate lesson sequence from the old sidebar (which lived in Liquid includes, not frontmatter, so it wasn't extractable). This needs a manual pass in the admin panel later. Flagged in the stage board rather than silently shipped wrong.

**Failed / abandoned**

- Nothing failed outright this session — the `auth.is_admin()` permission error was caught and fixed before any bad state landed in the DB.

**Next session — start here**

1. Stage 4 — assets. Prune orphans (28.1 MB, list already known) → convert referenced images to WebP → upload to Cloudinary → PDFs as `raw`, uncompressed → emit `scripts/image-map.json`.
2. Write and run the follow-up pass that resolves every `image` block's `_src` against `image-map.json`, writes `publicId`, and drops `_src`.
3. Do **not** start Stage 5 (public site) until every image block has a real `publicId` — otherwise the first site build ships broken images.

---

## 2026-07-25 — Session 3: Stage 1 scaffold + Stage 3 dry-run

**Done**

- Scaffolded Next.js 16.2.11 (Turbopack default → forced `--webpack` because unplugin-icons requires it).
- Installed: `@supabase/supabase-js`, `@supabase/ssr`, Tailwind v4, `@tailwindcss/typography`, `unplugin-icons`, `@iconify/json`, `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`, `cheerio`, `gray-matter`, `nanoid`.
- shadcn/ui: configured manually (init requires TTY; components.json + CSS vars written by hand). Radix UI base.
- Globals.css: shadcn neutral theme (OKLCH), dark mode via `.dark` class, typography plugin.
- next.config.ts: Cloudinary `remotePatterns` + unplugin-icons webpack plugin.
- Lib layer: `lib/types.ts` (Block types), `lib/content.ts` (choke point), `lib/supabase/server.ts`, `lib/supabase/client.ts`, `lib/supabase/admin.ts`, `lib/database.types.ts` (stub).
- Supabase schema: `supabase/schema.sql` — categories, docs (blocks jsonb, D-11), testimonials, resources, leads, site_settings, RLS, 7 category seed rows, db_size() helper. Not yet applied — needs user action.
- Extraction script: `scripts/extract-docs.mjs` — dry-run, 132 files → JSON. Result: **64/52/15/0** (matches baseline). URL map: 131 entries in `scripts/url-map.json`.
- TypeScript clean (`tsc --noEmit` exits 0).

**Findings worth remembering**

1. **Turbopack + unplugin-icons** don't mix. Solution: `next dev --webpack` in package.json scripts. Production builds were already webpack; this aligns dev with prod.
2. **shadcn@4.14.1 init now asks which base library** (Base UI / React Aria / Radix UI via arrow-key menu — no TTY, no auto). Chose Radix UI; set up components.json manually. This is fine.
3. **CSS variables format changed for Tailwind v4**: uses OKLCH values and `@theme inline {}` block instead of `:root { --background: hsl(0 0% 100%) }`. globals.css updated accordingly.
4. **Classification bug (fixed in session)**: initial classifier checked raw file for `class="row"` — ALL files have this in the outer Liquid chrome. Fixed to check inside `.doc-content` only.

**Failed / abandoned**

- `npx shadcn@latest init -y` — exits 0 but blocks on a non-TTY arrow-key prompt. Resolved by manual setup.

**Next session — start here**

1. ⚡ **User must run `supabase/schema.sql`** in the Supabase SQL editor first. This also resets the pause clock.
2. Write the DB-insert version of `scripts/extract-docs.mjs` (add `--write` flag, `upsert` on conflict `path`).
3. Run it dry-run first, then `node scripts/extract-docs.mjs --write` to populate.
4. Verify: 131 rows in `docs`, 7 in `categories`, no Liquid/Bootstrap residue.

---

## 2026-07-24 — Session 1: audit, decisions, scaffolding of the record

**Done**

- Audited the Jekyll source at `C:\Users\Raptor\Downloads\docs-master\docs-master`.
  Findings recorded in `CLAUDE.md` §2.
- Captured `urls-before.txt` — **140 URLs**. This is the acceptance test for the entire
  migration: the diff against `urls-after.txt` must be empty before cutover.
- Resolved all six open architecture questions with the user → `docs/DECISIONS.md` D-01…D-08.
- Received Cloudinary credentials (account `docslca`). Written to `.env.local`;
  **verified git-ignored** via `git check-ignore` before anything else was written.
- Created `CLAUDE.md`, `docs/DECISIONS.md`, `docs/ASSETS.md`, this file, `.gitignore`,
  `.env.example`.

**Findings worth remembering**

1. **The contact form has never worked on GitHub Pages.** It posts to
   `<?=$_SERVER['PHP_SELF']?>` — PHP, on a static host. Every submission since the site
   moved to Pages has gone nowhere. Leads have been silently lost.
2. **Search has never worked either.** `search.json` is 0 bytes; `_includes/search.html`
   is a bare form with no JavaScript behind it.
3. ~~`/resourses/` is misspelled and stays misspelled.~~ **Overturned by D-12** — it
   becomes `/resources`.
4. ~~`box-model` trailing-slash exception.~~ **Overturned by D-12** — everything moves to
   `trailingSlash: false` under `/tools/`.
5. ~~`graphics-design` is 181 MB, mostly prunable.~~ **Overturned by measurement** — only
   28 MB of the 216 MB is orphaned; ~90 MB is *referenced PDFs*. See `docs/RESEARCH.md` §2.
6. Only the contents of `<div class="doc-content">` is real content in each file.
   Everything outside it is Bootstrap grid scaffolding and Liquid includes.
7. Four near-duplicate sidebar includes exist. They collapse into one data-driven
   `<DocSidebar />`.

**Late in the session — architecture reversed**

The user moved from MDX back to **Supabase free tier** (D-10), for future upgrade room
(student accounts), a more professional editing surface, and no deploy wait on publish.
D-01, D-06, D-07 and D-09 are all superseded. `docs/ADMIN.md` written.

Two free-tier risks were raised and mitigated in the same stroke — the project pauses after
7 days idle, and free tier has no automated backups. One daily GitHub Action pings the DB
*and* commits a content export, solving both for free.

Worth noting for the record: reversing D-01 cost about twenty minutes of doc edits and
zero code, because no code existed yet and `lib/content.ts` was already the mandated
choke point. That is the argument for keeping it.

**Two more reversals, same session**

- **D-11 — lessons are typed blocks**, not one rich-text blob. Admin panel is a block
  editor on shadcn/ui + dnd-kit. Widget catalog derived from measured content, not
  invented: 634 code snippets, 802 headings, 78 tables, 166 images, and a long tail of 8
  callouts / 3 iframes / 2 videos. Phase 1 is 5 widgets covering ~95%. See
  `docs/CONTENT-MODEL.md`. Cost: Stage 3 must *segment* HTML, not dump it.
- **D-12 — the site is not indexed by Google**, so URLs are free to change. This is the
  largest de-risking event so far: it removes byte-for-byte URL preservation, the misspelled
  `/resourses/`, the trailing-slash exceptions, and most of Stage 9. New scheme in
  `docs/URLS.md`. ⚠️ **Unverified** — someone should run `site:docs.learncomputer.in`
  before this is fully relied on.

- **D-13 — UI libraries open**, under a performance budget (JS < 100 KB gz, Lighthouse
  ≥ 95). Iconify accepted but **compiled via `unplugin-icons`**, never the runtime-fetch
  mode. Added `cmdk` (⌘K palette), `sonner`, `dnd-kit`, Tiptap, CodeMirror 6, `motion`.
  Dark mode required. See `docs/UI.md`.

**Failed / abandoned**

- Nothing built yet, so nothing failed. Worth noting instead: **four decisions were
  reversed within hours of being made** (D-01, D-06, D-07, D-09). All were cheap because no
  code existed. This is the argument for having settled architecture *before* Stage 1, and
  for the `lib/content.ts` choke point.

---

## 2026-07-24 — Session 2: research day (no code, by design)

User's instruction: *"We are not building the project today but researching everything, so
that we can start from tomorrow."* Everything below is measured or verified. Full write-up
in **[RESEARCH.md](RESEARCH.md)**.

**Done**

- Parsed all 132 lesson files with cheerio to answer the one question the timeline depends
  on: **how hard is extraction?** Answer: 0 hard failures, 15 files needing judgment.
- Corrected the asset numbers, which were wrong in two directions at once.
- Verified Next.js and Supabase facts against current sources (six-month-old assumptions).
- Checked the indexing claim from outside.

**Findings that changed existing decisions**

1. ⚠️ **The prune estimate was wrong.** `MIGRATION-PLAN.md` promised "30–50% free savings";
   measured it is **13%** (28 MB of 216 MB). The content genuinely uses its images.
   **~90 MB is PDFs** linked with `<a href>` — invisible to an `<img src>` scan, which is
   how the first pass mis-classified them as orphans. `ASSETS.md` rewritten.
2. ⚠️ **Next.js 16.2.11 is current LTS**, not 15. Corrected everywhere. App Router / ISR /
   `revalidateTag` unchanged in shape, so no rework — but do not copy Next 15 snippets out
   of `MIGRATION-PLAN.md` without checking them.
3. ⚠️ **Supabase free tier allows only 2 active projects.** New constraint; check what
   already exists before creating one.
4. ⚠️ **D-12 needs a footnote.** No lesson page is indexed — the decision stands — but the
   domain *is* crawled and **two PDF asset URLs are in Google's index**. They need 301s to
   Cloudinary or the migration creates the site's first indexing errors.
5. **The 15 "hard" files are the best opportunity in the project.** They contain working
   `<form>`, `<select>`, `<textarea>` and inline `<style>` demos. Converting them to
   `tryit` blocks turns the most awkward content into the site's strongest pages.
6. `heading` blocks must allow **levels 2–6**, not 2–4. `CONTENT-MODEL.md` fixed.
7. **89 of 131 internal links are already broken on the live site**, including
   `tryit.asp?filename=trycss_text` — a leftover W3Schools link. Pre-existing, not caused
   by the migration, and nearly free to fix while rewriting links anyway.

**Failed / abandoned**

- First asset analysis produced **157 MB of "orphans" — wrong.** Two bugs: it counted only
  `<img src>` and ignored `<a href>` (hiding 90 MB of linked PDFs), and its path
  normaliser stripped `/` before `../`, so Liquid-prefixed paths never resolved. Caught
  because the same file appeared as both "orphan" and "unresolved". **Lesson for Stage 3:
  normalise paths in a loop until stable, and treat any internal contradiction in a report
  as a bug in the report, not a finding.**
- Did **not** verify indexing authoritatively. An external search cannot prove absence —
  Search Console is the only real answer. Still open.

**Supabase credentials received** (end of session 2). Project `ipurerfngdvoxbypfdzt`
verified live — GoTrue v2.193.1 responding, service-role and anon keys both valid, JWT
`ref` matches the project URL, keys valid to 2036. Database is empty; no schema yet.

*Diagnostic note so nobody re-chases it:* `GET /rest/v1/` returns **401 for the anon key by
design** — that endpoint is service_role-only (`"Only the service_role API key can be used
for this endpoint"`). It is not a broken key. Test anon against `/auth/v1/settings` instead.

**✅ D-12 CONFIRMED — the last open assumption is closed.** The user has no Search Console
property for this domain, and the site has no `sitemap.xml` (404) and no real `robots.txt`.
Google was never given a way to discover these 132 lessons. **The project's single largest
risk — losing organic traffic in migration — is now zero, because there is none to lose.**
Stage 9 flips from *parity defence* to *foundation build*; Stage 10 gains "create Search
Console + Bing properties and submit a sitemap", which has never existed for this site.

**Next session — Day 1, in order**

1. ~~Search Console check~~ — ✅ resolved, nothing blocking.
2. Apply the Stage 2 schema + RLS (`MIGRATION-PLAN.md` §2, adjusted for `blocks jsonb`
   per D-11). Doing this also resets the pause clock.
3. Scaffold: Next.js 16 LTS + Tailwind + shadcn + Iconify(`unplugin-icons`). Nothing else.
4. **Write `scripts/extract-docs.mjs`** — the critical path. Dry-run to JSON files on disk,
   no DB writes. Must emit `extract-report.json` *and* `url-map.json`.
5. Review report against the known baseline: 65 clean / 52 mechanical / 15 demos. A
   materially different split means the script is wrong, not the content.
6. Hand-review the 15 demo files and decide `tryit` vs `richtext` per file.

**Do not** start the public site build until step 5 matches. Everything downstream depends
on the extraction being trustworthy.

## 2026-09-03 — Session 79 (cont'd 16): 6 cybersecurity infographics added

**Done**
- User supplied first 6 of 11 ChatGPT infographics for cybersecurity (`1.png`-`6.png`
  in `.extra-images/cybersecurity/`). Read and matched each to its lesson against
  `.extra-images/cybersecurity/PROMPTS.md` (exact title-text match, no ambiguity).
- Renamed to slug names, wrote `scripts/add-cybersecurity-infographics.mjs`, dry-ran
  clean, ran for real — appended one image block (en+bn alt/caption) each to:
  `why-cybersecurity-matters`, `threat-landscape`, `malware-deep-dive`,
  `phishing-social-engineering`, `safe-browsing`, `email-security`.
- Revalidated all 6 `doc:` tags locally, verified live via curl — all 6 pages serve
  the new image. See D-125.

**Next session — start here**
- 5 infographics still pending from the user: `mobile-device-security`,
  `wifi-and-vpns`, `backing-up-data`, `social-media-privacy`,
  `ransomware-identity-theft-response` (PROMPTS.md prompts 7-11).
- O-34 still open: hard-delete 4 unpublished syllabus stubs via `/admin`.

## 2026-09-03 — Session 79 (cont'd 17): new "Vibe Coding" lesson added to `ai`

**Done**
- User supplied two roadmap.sh PDFs (`claude-code.pdf`, `vibe-coding.pdf`), asking
  if either fit the `ai` course. Judged Claude Code roadmap too deep/tool-reference
  for this course (not built); judged Vibe Coding roadmap the right altitude, a
  real content gap (built).
- New lesson `ai/vibe-coding` (en+bn, 37 blocks each) — vibe coding concept, plan
  before you code, standards early, prompting practices, context document, context
  management, AI-assisted debugging, git discipline, testing by default, never
  hardcode secrets. Inserted at sort_order 12, bumped 12 following lessons up one.
  Built via `scripts/create-vibe-coding-lesson.mjs`.
- Caught + fixed an off-by-one in the bump loop (`>` vs `>=`) that skipped one doc
  and caused a sort_order collision — fixed directly, corrected script, re-verified
  clean 1-24 order.
- Revalidated (`doc:` tags for all shifted lessons + `sidebar:ai` + `categories-list`
  — not a bare `ai` tag, which doesn't exist) and verified live: lesson renders
  en+bn, category page/sidebar shows correct order. See D-126.

## 2026-09-03 — Session 79 (cont'd 18): `advanced-prompt-engineering` extended

**Done**
- User supplied a third roadmap.sh PDF (`prompt-engineering.pdf`). Most of it already
  covered across `ai/prompt-engineering-basics` and `ai/advanced-prompt-engineering`.
  Two real gaps found: sampling parameters (temperature/top-K/top-P/max
  tokens/stop sequences) and a few more reasoning techniques (step-back,
  self-consistency, ReAct).
- Added both as new sections to `ai/advanced-prompt-engineering` (en+bn), not a new
  lesson — via `scripts/extend-advanced-prompt-engineering.mjs`. Rest of the PDF
  (fine-tuning, debiasing/ensembling, self-eval, calibration, red teaming, prompt
  versioning/production concerns) judged out of scope, same altitude call as the
  Claude Code roadmap. Revalidated, verified live en+bn. See D-127.

## 2026-09-03 — Session 79 (cont'd 19): 2 capstone lessons (programming, css)

**Done**
- User supplied `software-design-architecture.pdf` and `design-system.pdf`. Both
  mostly out of scope (enterprise architecture, design-systems-team process) — same
  altitude call as every other "too deep" roadmap this session.
- Built the one beginner-appropriate slice from each as a new capstone lesson:
  `programming/clean-code-and-basic-oop` (clean code habits + basic OOP pillars,
  sort_order 20, category end) and `css/design-systems-and-component-thinking`
  (design tokens tied to `css/variables`, atomic design, sort_order 50, category
  end). Both en+bn, matching each category's existing bn convention (pure Bangla
  for programming, Banglish for css).
- Dry-ran clean, ran for real, revalidated `doc:` + `sidebar:` tags, verified live
  en+bn and in both category listings. See D-128.

---

## 2026-09-04 — Session 79 (cont'd 20): Cybersecurity infographics complete (11/11)

**Done**
- User supplied the last 5 ChatGPT infographics (`mobile-device-security`,
  `wifi-and-vpns`, `backing-up-data`, `social-media-privacy`,
  `ransomware-identity-theft-response`). Visually confirmed each against
  `PROMPTS.md` #7-11 before renaming — all matched, in timestamp order.
- Built `scripts/add-cybersecurity-infographics-2.mjs` (companion to the first
  6-image script). One wrong path guess caught cleanly by dry-run
  (`cybersecurity/wifi-vpns` → actual `cybersecurity/wifi-and-vpns`), fixed,
  re-ran clean.
- Ran for real (5/5), revalidated `doc:` tags, verified live via curl. Cybersecurity
  category is now fully done — 18 lessons, 4 real screenshots, 11 infographics, all
  en+bn. O-33 closed. See D-129.

**Next session starts here**
- `cybersecurity-category-pending` memory file should be deleted (nothing pending).
- O-34 still open (admin-panel hard-delete of 4 syllabus stubs — needs a human
  admin session).

---

## 2026-09-04 — Session 79 (cont'd 21): programming/intro infographic

**Done**
- User supplied one ChatGPT infographic matching `programming/intro`. Built
  `scripts/add-programming-intro-infographic.mjs`, dry-ran clean, ran for real,
  revalidated, verified live. Appended at bottom, en+bn. See D-130.

---

## 2026-09-04 — Session 79 (cont'd 22): 5 new tools (SERP Previewer + 4 WordPress)

**Done**
- User asked for tool-idea brainstorm across wordpress/photoshop/freelancing/SEO/career —
  confirmed all exist as lesson categories with zero tools, gave ranked ideas per area tied
  to real lessons. User picked "build all the WordPress tool, SERP Snippet Previewer".
- Built and shipped: `/tools/serp-preview`, `/tools/wp-template-hierarchy`,
  `/tools/wp-hooks-timeline`, `/tools/wp-query-builder`, `/tools/wp-enqueue-generator` —
  full en+bn, both static routes, linked to real lessons. Fact-checked every WordPress
  tool's data against the site's own already-published lessons before writing code.
- Caught and fixed one real bug in the live browser pass: a CSS Grid `min-width:auto`
  overflow on the SERP tool blowing the page 500px+ past viewport width. tsc clean, full
  build clean (all 10 routes static), zero secrets in build output, all 5 tools verified
  interactively in a real browser after the fix. See D-131.
- Follow-up: added the 5 tools to the "Tools" nav submenu (`nav_items`, script-based
  write) and gave them proper mega-menu icons (`lib/nav-megamenu.ts` `ITEM_META` +
  a new "SEO & WordPress" group) — they were falling into the generic fallback icon.
  Verified live. See D-131.

## 2026-09-04 — Session 79 (cont'd 23): wp-hooks-timeline + wp-query-builder expanded

**Done**
- User asked to make these two "as detailed as possible... include everything".
- WordPress Hooks Timeline: added a categorized Hook Reference below the existing
  15-hook timeline — 6 categories, ~27 more hooks, action/filter badges, type-aware
  generated snippet.
- WP_Query Args Builder: expanded from ~10 args to the full commonly-used surface —
  post status multi-select, paged/offset, sticky posts, category/tag include+exclude,
  a full Taxonomy Query builder, a full Meta Query builder, a Date Query (simple +
  range modes), fields, performance-cache flags. Codegen now produces correctly
  nested PHP arrays. Presets 5 → 8.
- Added `min-w-0` defensively everywhere (same overflow-gotcha class as D-131) and
  `className` support to the shared `Section` component. tsc clean, full build clean,
  both en+bn verified live (screenshot tool was flaky mid-session — worked around via
  direct JS-eval/DOM checks). See D-132.

## 2026-09-04 — Session 79 (cont'd 24): Typing Test app (new, standalone)

**Done**
- User asked for a monkeytype+typingtest.com-style typing test, standalone in the
  main nav (not under Tools). Discussed features first, locked 3 scope decisions via
  AskUserQuestion: English-only content for v1, localStorage-only (no backend), full
  proposed scope.
- Built `/typing-test` + `/bn/typing-test` — top-level nav item, 5 modes (time/words/
  quote/zen/custom), difficulty ladder, results screen with a WPM graph and keyboard
  error heatmap (both via the site's own `--primary` token, no new palette), 8-ish
  presets worth of config, localStorage history.
- Caught and fixed 2 real bugs in the live browser pass: a hydration mismatch (same
  class as the Lorem tool's D-87 fix) and a stale-closure bug in the results-timer
  `setInterval` that froze WPM/results at the very first keystroke's state — fixed
  with refs re-synced every render. Re-verified with a real full test run afterward.
- Follow-up: widened the whole layout (full-width, not the ~1000px tools container)
  and turned the 5-row-stacked config bar into one flex-wrap line. tsc clean, full
  build clean, both routes static, zero secrets. See D-133.
- Proposed more feature ideas (code-mode via `lib/shiki.ts`, weak-key practice from
  heatmap data, blind/focus modes, lessons track, share-as-image) — not built yet,
  pending user pick next session.

## 2026-09-04 — Session 79 (cont'd 25): Typing Test cursor fix + 4 features

**Done**
- User reported the caret always showing at the end of the word instead of the
  real typed position — real bug (rendered unconditionally after all cells), fixed.
- Built the 4 features the user picked: Weak Keys practice (cumulative per-letter
  error tracking, gated behind a real minimum, weighted word picker), Focus mode
  (hides this component's own chrome while a test runs), Structured Lessons track
  (`/typing-test/lessons`, 10 original hand-authored drill lessons, progress saved
  per lesson), Share as image (canvas-drawn result card, real download).
- Also added: font-size slider, custom/unlimited time mode (counts up, manual
  stop via Enter, still tracks real accuracy unlike Zen).
- User said their own dev server is already running — stopped starting/killing
  dev servers this session going forward; verified via tsc + live checks against
  their server instead of fresh `npm run build`.
- **Open item**: `/typing-test/lessons` 404s on their currently-running dev server
  — files confirmed correct on disk, this is Next dev's known route-manifest
  staleness for a brand-new nested route folder, needs their server restarted
  (left for them, per the above). Everything else verified working live. See D-134.

## 2026-09-04 — Session 79 (cont'd 26): /typing-test/lessons — real fix, not staleness

**Done**
- User restarted their dev server; `/typing-test/lessons` still 404'd — the D-134
  staleness guess was wrong. Real cause: `proxy.ts` middleware routes any 2-segment
  path through the docs `[category]/[slug]` lookup unless it's `/tools/*` — added
  `typing-test` to that exemption. Hot-reloaded, no restart needed, verified live.
- Second bug caught in the same verification pass: lesson accuracy showed 136%
  (impossible) — a word-boundary-space bonus incremented `correct` without a
  matching `total` in `lessons-app.tsx`. Fixed; re-verified a clean run reads
  exactly 100%, not over. Checked the main app's own accuracy calc for the same
  shape — it's safe by construction there (different denominator formula).
- All 10 lessons confirmed rendering, ran one end-to-end successfully. See D-135.

## 2026-09-04 — Session 79 (cont'd 27): Typing Test — customizable text colors

**Done**
- User asked for a font-color option since the default text "sometimes may not be
  visible" — added untyped/typed text color pickers to Customize, overriding the
  default low-opacity gray via inline style, with a reset-to-default link.
- Along the way, fixed a real gap: every Customize setting (sound, caret, font
  size, focus mode) was resetting on every page load — persisted all of them to
  localStorage now, loaded the same hydration-safe way as the word list.
- Verified via `javascript_tool` (native color inputs open an OS dialog,
  can't be automated directly) — color applied live, survived a full reload.
  tsc clean, zero console errors. See D-136.

## 2026-09-04 — Session 79 (cont'd 28): accent themes + word transition + capped text view

**Done**
- User asked for accent color themes, a word-by-word transition, and reported a
  real bug: long/unlimited durations made the page absurdly tall since every word
  rendered inline. Fixed all three.
- 4 accent presets (orange/blue/green/purple), same lightness/chroma recipe as the
  site's own `--primary` token just hue-rotated, applied via a scoped CSS variable
  on the page's own wrapper — cascades to buttons/highlights/caret/slider for free.
- Active word now fades its highlight in/out (`transition-colors`) and auto-scrolls
  into view as typing advances.
- Capped the word-stream view to ~5.5 lines (`max-height` + `overflow:hidden`,
  scrollIntoView-driven) — page height is now bounded regardless of duration.
  Follow-up ask mid-turn: fade the bottom lines so it "feels like text is floating
  up" — added a CSS mask-image gradient, dissolves the last ~1.5 lines.
- tsc clean throughout, live-verified every piece including persistence across
  reload. See D-137.

---

<!--
Template for a new entry:

## YYYY-MM-DD — Session N: <one-line theme>

**Done**
-

**Findings worth remembering**
-

**Failed / abandoned**   ← keep this section honest, it saves the most time later
-

**Next session — start here**
1.
-->
