# SanoVault Mobile: scope, architecture and status

The phone, iPad and Mac experience of SanoVault. The website in `../sanovault-web` is both the desktop experience and the API. This file tracks mobile status and open work. See the [product roadmap](../ROADMAP.md) for cross-platform priorities, the [mobile README](./README.md) for build and release steps, and [DESIGN.md](../DESIGN.md) for visual and interaction rules.

## Principles

1. **Same backend.** No separate mobile service. Base URL defaults to `https://www.sanovault.com`; override with `--dart-define=API_URL=...`.
2. **Bearer-token auth.** The app never uses web cookies. A token comes from Sign in with Apple (`POST /api/auth/mobile/apple`), email and password (`/api/auth/mobile/password`) or the web bridge (`sanovault://auth?token=`). It is kept in secure storage and revoked on sign-out.
3. **Beta acknowledgement first.** No health data is requested before the current terms are accepted.
4. **The server is the source of truth, with an on-device cache.** Lightweight JSON (people, dashboard, records, readings, notes) is cached in secure storage so screens open instantly and work offline for up to 30 days since the last online check. Additions made offline (readings, notes, reports) are queued and sent when the connection returns. The cache and queue are wiped on sign-out.
5. **Parity of flows, not pixels.** Labels and data match the website; layout follows iOS conventions.
6. **Bundle ID** `com.sanovault.app`, share extension `com.sanovault.app.ShareExtension`, App Group `group.com.sanovault.app`.

## Architecture

- Flutter 3.47, Dart 3.13, `CupertinoApp`.
- `http` client with bearer auth; `flutter_secure_storage` for the token and the cache; `shared_preferences` for the last-used person.
- `SessionController` holds sign-in state and owns the shared **`PeopleStore`**. Every screen reads the people list from it (memory, then cache, then network) through the `PeopleAware` mixin, so pickers never wait on a fetch.
- Per-person lists (reports, readings, notes) follow *cache first, refresh in the background*, with a generation counter so a slow response for a previous person is ignored.
- Share sheet: `share_handler` plus the iOS extension open the import screen, which uploads and creates a "needs review" record; the server reads the document in the background.
- Reports can be scanned (`cunning_document_scanner`), picked from photos or files, and viewed with `pdfrx` (PDFKit on Apple platforms).

## Tabs

Home · Reports · Log · Medicines · More. See [../DESIGN.md](../DESIGN.md#navigation) for what each contains and the rules behind it.

## Status

| Area | Status |
| --- | --- |
| Sign-in (Apple, email, web bridge), beta gate, session restore, sign-out | Done |
| Home, households, invites, add person, person profile and edit | Done |
| Reports: list by document date with month headers, search, needs-review filter, detail, document viewer, offline copies | Done |
| Add a report: scan, photos, files; OCR, classify, tag; password-protected PDFs; offline queue | Done |
| Share-sheet import | Works on iOS. Implemented on Android and awaiting device testing. PDFs are unlocked on the server with the person's saved passwords. |
| Medicines: list, scan a label, review before saving, mark as stopped | Done |
| Log tab; Symptoms & Notes (edit, delete, backdate, grouped by date); Blood pressure (edit, delete, 7/30/90-day history, average); Height and weight; Vaccinations | Done |
| Doctor packet | Done |
| Privacy controls: AI processing consent, account deletion, privacy policy | Done |
| macOS Folder Check | Done; see [../FOLDER-CHECK.md](../FOLDER-CHECK.md) |
| Teal palette and new navigation | Done, awaiting on-device visual review |
| Apple Health / Health Connect blood-pressure sync (server endpoint exists) | Not started in the app |
| Push notifications for report review and medicine reorder | Implemented in the current workspace. Verify delivery and permissions on device and in the release build. |

## Open work

Use the [product roadmap](../ROADMAP.md) to sequence cross-platform work.

1. **P0 capture verification.** Phone-camera scanning and iOS share-sheet import already work. Verify Android share-sheet import on device, including fresh sign-in, explicit person selection, offline retry, and password-protected PDFs. Time first capture and retrieval and review the palette and navigation on device.
2. **P0 review inbox.** Build on the existing count and filtered list. Add a cross-person queue, quick corrections, and notification entry. Verify report-review push delivery on both platforms and keep notification text generic.
3. **P0 visit handoff.** Surface the doctor packet and scoped browser sharing from the relevant person's records. Test the recipient path on a phone browser.
4. **P0 accessibility on core flows.** Verify screen-reader labels, large text, contrast, and clear loading, empty, and error states. Guard unsaved changes when switching person mid-entry.
5. **P1 recurring care.** Support person-scoped caregiver roles, timeline and source-linked summaries as their shared web/API work lands. Verify the in-progress medicine reorder notifications. Validate demand for dose reminders separately.
6. **Later mobile improvements.** Offline editing for queued notes and readings, blood-pressure charts and Apple Health / Health Connect sync, broader accessibility, cache performance for large lists, widget coverage for Log, Reports and Symptoms, and dependency upgrades.

## Decisions on record

- Family tab removed; people management lives under More → People and on Home.
- Pinned notes removed; strictly newest first.
- "Add a report" exists only under Reports (and via the share sheet and the Log tab).
- Palette: calm clinical teal (cream and coral retired).
