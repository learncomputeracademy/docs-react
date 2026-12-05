-- ============================================================
-- 016: Can a resource be previewed in an iframe? (2026-12-05)
-- Run in the Supabase SQL editor. Filled by scripts/check-embeddable.mjs:
-- false when the site sends X-Frame-Options DENY/SAMEORIGIN or a CSP
-- frame-ancestors that excludes us; null = not checked / unreachable (the
-- /resources preview pane then simply tries the iframe).
-- ============================================================
alter table resources add column if not exists embeddable boolean;
