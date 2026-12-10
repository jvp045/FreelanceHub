# FreelanceHub — GitHub Pages edition

The News menu is temporarily omitted from `js/site.js`; all news posts are preserved.
To restore it, set `NEWS_MENU_ENABLED = True` in the parent `scripts/add_pages_news.py`,
run that script, refresh the site.js cache key in HTML pages, and publish the changes.

Upload the **contents of this folder** to the root of a dedicated GitHub repository (or its `/docs` folder). Do not upload the parent project, runtime database or owner key.

In repository Settings → Pages, select Deploy from a branch, select your branch and `/(root)` (or `/docs`), and save. GitHub's branch publisher cannot select an arbitrary folder named Freelance GitHub Pages. Uploading this folder's contents into the repository root is the simplest option.

Works at both `https://user.github.io/` and `https://user.github.io/repository/`. No build, Python server, database or API is needed in production. Do not test by double-clicking HTML files: JSON fetch requires HTTP(S). For local preview, run `python -m http.server 8090` in this folder.

Included: homepage, search/filter/load-more, layout modes, platform guides, shareable opportunity pages, verified referral links, information pages and all public listings from the export. Share links use `opportunity.html?id=...` and work without server rewrites.

This is a dated snapshot. No hourly scraping, owner dashboard, live traffic ranking or contact submission runs on GitHub Pages. Trending reflects the export; featured roles fill an empty panel. Existing referral URLs are preserved, but referral programs and listings can change.

To update: refresh the main application's sources, then run `python scripts/export_github_pages.py` from the parent project and upload the exported files again. The exporter copies an explicit public allowlist; it never copies credentials, private messages or browser sessions.

Exported at: 2026-11-25T19:45:03+00:00
Listings: 1068

## SEO release — 3 December 2026

The custom domain is freelancehub.co.in. Google Analytics remains G-4J6WLKD4Q3.
This edition includes real HTML opportunity pages under jobs/, unique metadata,
canonical URLs, robots.txt, sitemap.xml, and a custom 404 page. Old query-string
share links continue to resolve to the matching HTML page. Removed listings have
no Apply link and are excluded from indexing. Incomplete source fields are not
invented for Google JobPosting rich-result markup.

This remains a static snapshot. Mercor is a dated snapshot pending automated
access verification. Turing currently has no published roles with verified new
account referrals. Begun coverage is its public featured selection only.

The parent project maintains scripts/prepare_pages_release.py and
scripts/check_pages_release.py. Run both after refreshing the backend database;
review and test changes before committing/pushing this repository. The regular
export script also calls the SEO preparation step. No backend/database/session
credentials belong in this repository.
