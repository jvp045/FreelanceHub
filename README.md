# FreelanceHub — GitHub Pages edition

Upload the **contents of this folder** to the root of a dedicated GitHub repository (or its `/docs` folder). Do not upload the parent project, runtime database or owner key.

In repository Settings → Pages, select Deploy from a branch, select your branch and `/(root)` (or `/docs`), and save. GitHub's branch publisher cannot select an arbitrary folder named Freelance GitHub Pages. Uploading this folder's contents into the repository root is the simplest option.

Works at both `https://user.github.io/` and `https://user.github.io/repository/`. No build, Python server, database or API is needed in production. Do not test by double-clicking HTML files: JSON fetch requires HTTP(S). For local preview, run `python -m http.server 8090` in this folder.

Included: homepage, search/filter/load-more, layout modes, platform guides, shareable opportunity pages, verified referral links, information pages and all public listings from the export. Share links use `opportunity.html?id=...` and work without server rewrites.

This is a dated snapshot. No hourly scraping, owner dashboard, live traffic ranking or contact submission runs on GitHub Pages. Trending reflects the export; featured roles fill an empty panel. Existing referral URLs are preserved, but referral programs and listings can change.

To update: refresh the main application's sources, then run `python scripts/export_github_pages.py` from the parent project and upload the exported files again. The exporter copies an explicit public allowlist; it never copies credentials, private messages or browser sessions.

Exported at: 2026-11-25T19:45:03+00:00
Listings: 1068
