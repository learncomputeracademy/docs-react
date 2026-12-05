"""Import the thestocks.im directory into our resources tables.

Used with the site owner's permission (the user's email agreement, 2026-12-05).
Source: their public data file https://thestocks.im/data/library.json.

    python scripts/import_thestocks.py                 # dry run: report only, no DB writes
    python scripts/import_thestocks.py --write         # create categories + insert tools
    python scripts/import_thestocks.py --write --include-other   # also their 2,250-item "Other" feed

What it does
- Maps each of their categories onto ours (CATEGORY_MAP); missing ones are created.
- Cleans links: drops ref/utm/affiliate parameters, resolves bit.ly-style short links.
- Skips any tool whose link is already in our table (same host + path), and any
  duplicate inside their data (first category wins).
- Keeps their name, description and date added (as created_at).
- Writes scripts/reports/thestocks-import.csv listing every row and what happened to it.

Favicons are not fetched here: run `node scripts/resource-favicons.mjs` afterwards.
Python 3.9+, standard library only. Reads keys from .env.local.
"""

import csv
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WRITE = "--write" in sys.argv
INCLUDE_OTHER = "--include-other" in sys.argv
SOURCE = "https://thestocks.im/data/library.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"

# their category id -> (our slug, display name, icon key from lib/resource-icons.tsx)
CATEGORY_MAP = {
    "stock-photos": ("free-images", "Stock Photos & Images", "image"),
    "stock-videos": ("stock-videos", "Stock Videos", "film"),
    "color-tools": ("colors", "Colors", "palette"),
    "gradient-tools": ("gradients", "Gradients", "wand"),
    "icon-sets": ("free-icons", "Icons", "shapes"),
    "icon-finders": ("free-icons", "Icons", "shapes"),
    "typography": ("free-fonts", "Fonts", "type"),
    "font-tools": ("webfont-generators", "Font Tools", "type"),
    "illustrations": ("illustrations", "Illustrations", "brush"),
    "mockup-tools": ("mockups", "Mockups", "box"),
    "design-tools": ("design-ui", "Design & UI", "layout"),
    "inspiration": ("inspiration", "Design Inspiration", "layers"),
    "design-systems": ("design-systems", "Design Systems", "blocks"),
    "for-figma": ("figma", "Figma Resources", "pen"),
    "prototyping": ("prototyping", "Prototyping & Wireframes", "layout"),
    "wireframe-tools": ("prototyping", "Prototyping & Wireframes", "layout"),
    "user-flow": ("prototyping", "Prototyping & Wireframes", "layout"),
    "handoff": ("prototyping", "Prototyping & Wireframes", "layout"),
    "ux-research": ("ux-research", "UX Research", "search"),
    "animation-tools": ("animation", "Animation", "rocket"),
    "image-tools": ("image-tools", "Image Tools", "camera"),
    "logo-tools": ("logo-tools", "Logo Tools", "pen"),
    "generators": ("generators", "Generators", "wand"),
    "builders": ("website-builders", "Website Builders", "globe"),
    "placeholder-texts": ("placeholder-text", "Placeholder Text", "text"),
    "sound-audio": ("audio", "Sound & Audio", "music"),
    "designer-podcasts": ("podcasts", "Podcasts", "music"),
    "social-media-tools": ("social-media", "Social Media Tools", "megaphone"),
    "instagram-tools": ("social-media", "Social Media Tools", "megaphone"),
    "productivity": ("productivity", "Productivity", "gauge"),
    "collaboration-tools": ("collaboration", "Collaboration", "briefcase"),
    "for-notion": ("notion", "Notion Resources", "book"),
    "job-boards": ("job-boards", "Job Boards", "graduation"),
    "resources": ("design-resources", "Design Resources", "book"),
    "other": ("more-tools", "More Tools", "box"),
}

TRACKING = re.compile(r"^(utm_.*|ref|ref_src|via|source|aff|affiliate|fpr|partner|campaign|_ga)$", re.I)
SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "rebrand.ly", "go.", "shrsl.com", "sjv.io", "pxf.io", "prf.hn")


def env():
    out = {}
    for line in (ROOT / ".env.local").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


ENV = env()
REST = ENV["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/") + "/rest/v1"
HEADERS = {
    "apikey": ENV["SUPABASE_SERVICE_ROLE_KEY"],
    "Authorization": "Bearer " + ENV["SUPABASE_SERVICE_ROLE_KEY"],
    "Content-Type": "application/json",
}


def api(method, path, body=None, prefer=None):
    headers = dict(HEADERS)
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(REST + path, data=data, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def resolve(url):
    """Follow a short link to the real site (HEAD, then GET if HEAD is refused)."""
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=15) as r:
                return r.geturl()
        except Exception:
            continue
    return url


def clean(url, display=None):
    url = url.strip()
    host = urllib.parse.urlsplit(url).hostname or ""
    if any(host == s or host.startswith(s) for s in SHORTENERS):
        url = display if display else resolve(url)
    parts = urllib.parse.urlsplit(url)
    query = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query, keep_blank_values=True) if not TRACKING.match(k)]
    scheme = "https" if parts.scheme in ("http", "https", "") else parts.scheme
    return urllib.parse.urlunsplit((scheme, parts.netloc, parts.path or "/", urllib.parse.urlencode(query), ""))


def key(url):
    p = urllib.parse.urlsplit(url)
    return ((p.hostname or "").removeprefix("www.") + p.path.rstrip("/")).lower()


def main():
    print("downloading", SOURCE)
    req = urllib.request.Request(SOURCE, headers={"User-Agent": UA})
    library = json.loads(urllib.request.urlopen(req, timeout=60).read())

    categories = {c["slug"]: c for c in api("GET", "/resource_categories?select=id,slug,name,sort_order")}
    existing = api("GET", "/resources?select=url&limit=100000")
    seen = {key(r["url"]) for r in existing}
    next_order = max([c["sort_order"] for c in categories.values()] + [0]) + 10

    report, to_insert = [], {}
    for cat in library:
        their = cat["id"]
        if their not in CATEGORY_MAP:
            print("  unmapped category, skipped:", their)
            continue
        if their == "other" and not INCLUDE_OTHER:
            for s in cat["sources"]:
                report.append([their, "", s["name"], s["url"], "skipped: 'Other' feed (use --include-other)"])
            continue
        slug, name, icon = CATEGORY_MAP[their]
        for i, s in enumerate(cat["sources"]):
            try:
                url = clean(s["url"], s.get("featuredDisplayUrl"))
            except Exception as e:  # malformed URL in their data
                report.append([their, slug, s.get("name", ""), s.get("url", ""), f"skipped: bad url ({e})"])
                continue
            k = key(url)
            if k in seen:
                report.append([their, slug, s["name"], url, "skipped: already listed"])
                continue
            seen.add(k)
            to_insert.setdefault(slug, (name, icon, []))[2].append({
                "name": s["name"].strip()[:120],
                "url": url,
                "description": (s.get("description") or "").strip()[:300] or None,
                "created_at": (s.get("dateAdded") or "2026-08-01") + "T00:00:00Z" if len(s.get("dateAdded") or "") == 10 else "2026-08-01T00:00:00Z",
                "sort_order": 1000 + i,
            })
            report.append([their, slug, s["name"], url, "added" if WRITE else "would add"])

    # Categories: create the missing ones, rename mapped existing ones.
    for slug, (name, icon, rows) in to_insert.items():
        if slug in categories:
            c = categories[slug]
            if WRITE and c["name"] != name:
                api("PATCH", f"/resource_categories?id=eq.{c['id']}", {"name": name, "icon": icon})
                api("PATCH", f"/resources?category_id=eq.{c['id']}", {"group_name": name})
                c["name"] = name
        elif WRITE:
            c = api("POST", "/resource_categories", {"slug": slug, "name": name, "icon": icon, "sort_order": next_order}, prefer="return=representation")[0]
            categories[slug] = c
            next_order += 10
        else:
            categories[slug] = {"id": None, "slug": slug, "name": name}

    total = 0
    for slug, (name, icon, rows) in to_insert.items():
        print(f"  {name:28} +{len(rows)}")
        total += len(rows)
        if not WRITE:
            continue
        cid = categories[slug]["id"]
        for start in range(0, len(rows), 200):
            batch = [dict(r, category_id=cid, group_name=name) for r in rows[start:start + 200]]
            api("POST", "/resources", batch, prefer="return=minimal")

    out = ROOT / "scripts" / "reports" / "thestocks-import.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["their_category", "our_category", "name", "url", "result"])
        w.writerows(report)
    skipped = sum(1 for r in report if r[4].startswith("skipped"))
    print(f"\n{'Inserted' if WRITE else 'Would insert'} {total} tools; skipped {skipped}. Report: {out}")
    if WRITE:
        print("Next: node scripts/resource-favicons.mjs, then revalidate the 'resources' tag.")


if __name__ == "__main__":
    main()
