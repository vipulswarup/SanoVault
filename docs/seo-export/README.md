# Distribb export (taken 2026-11-28, before trial expiry)

Distribb project 2613 (sanovault.com). Files here:

| File | Contents |
|---|---|
| `article-plan.csv` | All 30 articles: 1 published, 1 draft, 28 planned (to 2026-12-26) with keyword, style, slug |
| `drafts/medicine-list-app.html` | Full unpublished draft (the only article body not already on the site) |
| `gsc-pages-90d.csv` | Search Console pages, last 90 days |
| `gsc-queries-90d.csv` | Search Console queries, last 90 days |
| `ai-visibility.md` | AI-engine citations, tracked prompts, competitor citations |
| `project-settings.json` | Writing profile, audience, competitors, webhook target |

## Snapshot (90 days to 2026-11-28)

268 impressions, 4 clicks, average position 42.9. Nearly all clicks are brand queries.
Striking-distance pages: `/family-health-records` (pos 6.0), `/personal-health-record-app-india` (pos 10.3).
Biggest impression gap: `/guides/scan-old-medical-reports` (122 impressions, pos 57), `/guides/how-to-organize-medical-records` (64, pos 55).

## Things to act on

1. **Images are hosted on Distribb's S3 bucket** (`rebelgrowth.s3.us-east-1.amazonaws.com`). Local copies of the draft's 8 images are in `images/`. The published article's images and text were deliberately removed from this export.
2. **The draft contains an off-topic link** to a US daycare (`creativeworldschool.com`). It looks like an injected exchange link. Remove it before publishing.
3. The `/api/webhooks/distribb` route stops receiving posts once the connection ends.
4. Only 1 backlink was received through the exchange network. Confirm whether it stays live after cancelling.
