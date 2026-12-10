# Budget Gremlin — Build progress

Implemented from the fresh SPEC.md v0.1.0 baseline. Updated September 17, 2026.

## Delivered

- React/TypeScript responsive app: overview, transactions, monthly budgets, reports, accounts and settings; light/dark themes and installable PWA assets.
- Fastify API and SQLite migrations, exact integer-cent ledger, household owner/member authentication, invitations, CSRF checks and audit trail.
- Manual accounts/transactions, CSV mapping/preview/import, duplicate quarantine, replay protection, import undo, splits, refunds and confirmed transfers.
- Editable categories, category merging, ordered classification rules with preview, merchant defaults, manual locks and bulk review.
- Monthly plans, signed rollover, copy-forward, posted spending and separate pending commitments deducted from left-to-spend.
- Calendar comparisons, filters, category changes, budget versus actual, exact drill-down/export totals and incomplete-history warnings.
- Optional SimpleFIN adapter: encrypted credentials, discovery/linking, daily sync, bounded history backfill, retry states and reconciliation. No live credentials or bank enrollment used.
- Encrypted consistent backups, retention, restore command, disabled/mock AI seam, generated API reference, Docker Compose and deployment documentation.

## Milestone status

| Milestone | Implementation and local evidence | Remaining environment checks |
|---|---|---|
| M0 Foundation | Implemented; migration/auth/type/build checks pass; Compose configuration validates | Container build/start on x86 Linux |
| M1 Ledger | Implemented; CSV replay/overlap/undo, splits, transfers, revision and UI journey checks pass | Real statement reconciliation |
| M2 Classification | Implemented; rule precedence, protected manual edits and category merge regression pass | Household workflow feedback |
| M3 Budget | Implemented; exact golden calculations, signed rollover and pending behavior tests pass | Household workflow feedback |
| M4 Reports | Implemented; exact drill-down/export parity, calendar/coverage tests and 100k benchmark pass | Performance on target server |
| M5 Sync | Implemented; offline replay, pending transition, linking/backfill and failure-lock fixtures pass | Actual US Bank support, authorization and available history |
| M6 Release | Responsive, accessibility, keyboard, restore and PWA assets checked locally | Private HTTPS deployment and physical-phone installation |

These are implementation statuses, not a claim that target deployment or live-bank acceptance criteria have passed.

## Implementation assumptions

- Shared household ledger, USD and America/Los_Angeles are reversible defaults; not additional confirmed user decisions.
- SimpleFIN is the first optional connector. Low-cost sync was authorized in principle; provider purchase and actual US Bank connectivity remain unconfirmed.
- npm lockfile and Node 24 Docker runtime; Node's SQLite module avoids a separate native database addon. Local verification used Node 26 on macOS arm64.
- Indexed relational transactions/allocations/source aliases with JSON records for configuration entities; server-side sessions and scrypt passwords.
- Production expects an operator-managed private HTTPS reverse proxy. Compose binds only host loopback; VPN/LAN access goes through that proxy.
- Category merging requires first removing the source from budget plans, preserving explicit budget-history decisions.
- Missing provider records are not automatically deleted; absence alone does not establish removal.

## Verification evidence

- `npm run verify`: lint, TypeScript, **20 API/domain tests**, production build passed.
- `npm run test:e2e`: **7 browser tests** covering authenticated workflows, CSV import, logout protection, dialogs, responsive layouts (360/390 px), and axe checks across all six screens in both themes. Local run used an existing Chromium installation via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.
- `npm run bench`: 100,000 synthetic transactions; query + aggregation + serialization runs **408, 420, 365, 368, 402 ms** on Apple M1 Pro/macOS arm64. Not a measurement of the Linux target.
- `docker compose config --quiet`: passed. Docker daemon unavailable locally; image build/start not verified.
- Backup restore integration checks ledger preservation and authenticated encryption.
- SimpleFIN tests use fixtures only. No real transactions, subscriptions or paid AI services accessed.

## Local demo

The development server uses `data/demo.sqlite` containing synthetic data and a visible demo banner. Local configuration is ignored by version control. See README.md for creating a separate real household database, deployment, bank setup and recovery instructions.

## Subsequent implementation updates

- Added private LAN HTTPS deployment with Caddy and persistent Docker volumes. See `deploy/README.md` for generic operator instructions.
- Fixed first-time SimpleFIN account linking with atomic account creation and explicit account types. Sync windows are bounded to 45 days.
- Manual sync and the first daily scheduled job request recent activity first; subsequent jobs advance an independent historical cursor.
- Added optional OpenAI tasks and chat, encrypted credentials, estimated spending limits, local classification memory, review flags, and confirmed budget/recurring proposals. See README for safeguards and limits.
- Added category group selection and alphabetized, nested category groups in Settings.

Private deployment details and live financial diagnostics are deliberately excluded from the public repository. Earlier verification entries describe their original development checkpoints, not the latest production state.

## Docker deployment default and GitHub updates

Docker Compose now includes private HTTPS by default. The optional two-minute user-systemd deployer follows the kanban-calendar polling pattern, waits for successful CI for the exact commit, builds before restarting, backs up the ledger, and records success after health checks. Six offline deployment checks cover success, unchanged commits, CI deferral, failed build retry, startup failure, and forced rebuilds.

## Recurring plans and calendar

- Added recurring income, bills, subscriptions, transfers, and spending allowances with one-time, weekly, biweekly, twice-monthly, monthly, quarterly, and yearly schedules. Start dates, end dates, and short-month handling are explicit.
- Current and future monthly plans use scheduled amounts as minimums within existing category and income plans; scheduled transfers never inflate spending. Past plans and actual transactions remain separate.
- Added desktop calendar and mobile agenda, clear automatic payment matches, manual matching/unlinking, rescheduling, skipped occurrences, and estimated amounts.
- Local transaction-history analysis suggests recurring items for user acceptance without paid AI calls. No personal example schedules were seeded.
- Verification: 40 API/domain tests, lint, type checks, and production build; 10 browser tests including schedule-to-budget-to-calendar flows, both-theme accessibility, and mobile layouts. Synthetic fixtures only.

## Transaction shortcuts

- Added income, all money in, and all money out filters, combined with existing filters before pagination.
- Added a transaction-details action to create a reviewed recurring-plan draft from saved values, with explicit split-category and incoming-transfer account choices.
- Verified 41 API/domain tests, lint, type checks, production build, and all 11 browser scenarios (the new scenario rerun after correcting its heading selector). Test-only login limits accommodate the larger suite; production limits are unchanged.

## Recurring-plan deletion and concise summaries

Added a confirmed Delete action with revision protection, atomic override cleanup, and auditing. Deletion preserves ledger transactions and saved budget allocations. List summaries omit the start date; the edit dialog retains it. Verification: 42 API/domain tests, lint, type checks, build, and 11 browser scenarios (deletion scenario rerun after correcting its accessible-label selector).

## Local hostname and HTTPS aliases

Caddy can serve an optional private hostname alongside the LAN IP using its persistent private CA. The API accepts an explicit list of exact additional origins while retaining CSRF checks and rejecting lookalike origins. Deployment documentation covers client DNS and certificate trust. Verification: 43 API/domain tests, lint, type checks, build, six deployment checks, and Caddy configuration validation with and without a hostname.

## Archived accounts visibility

Accounts hides archived accounts by default and offers Show archived accounts to restore access to their edit cards. Transactions and reports retain history.

## PWA install and schedule navigation

Added a visible Install app action with browser install prompt support and Safari device-specific installation steps. Standalone installations hide the action. The manifest now declares a stable app identity and scope; Apple home-screen metadata is present. Financial API responses remain outside the service-worker cache. The recurring schedule area is labeled Bills & Income while its route/API stay compatible. Verified lint, typecheck, production build, and focused browser checks for installation guidance, standalone display, accessibility and 360px layouts.

## Bills & Income display controls

Added item-type and sort controls (name by default, next due, amount and category). Removed the top-right privacy badge. Verified 46 API/domain tests, lint, types, build and focused browser interaction.

## Simpler app navigation

Removed the desktop top bar, its breadcrumbs, install button and user initial. The color-theme control now sits at the bottom of the left navigation above the signed-in user. The sidebar promotion and its icon are removed. Mobile retains a compact menu button; browser-native PWA installation remains available. Verified lint/type/build, 46 API/domain tests, and 14 browser tests including both themes, accessibility and 360px layouts.

The bottom-left Logout icon now shows its name on hover and keyboard focus.

The sidebar workspace tile now shows the live household name from Settings and its initials, without a subtitle or chevron.

Removed the repeated site footer and its decorative leaf icon across app pages; mobile shell and desktop layout verified.

## Sidebar cleanup

Removed the household name and initials card from the left navigation. Household settings remain available under Settings; desktop and mobile navigation preserve their existing controls.

## Household user management

Settings now supports current-password-confirmed profile updates and owner editing of member names/emails; existing invite and password-change flows remain. Sessions expire 60 minutes after sign-in, with cookie lifetime aligned and background cleanup. Synthetic auth coverage confirms expiry and privilege checks.

## Shared joint-account feeds

Added explicit link of a second discovered checking feed with a matching four-digit account suffix, primary balance protection, and exact unique posted transaction aliasing across feeds. Ambiguous overlaps remain in review. Synthetic API tests cover rejection without confirmation or matching suffix, alias creation, and preservation of a manual edit.

## Recurring recent activity

Added on-demand Recent activity for each Bills & Income plan using confirmed calendar matches over three rolling months. API excludes unmatched lookalikes and leaves the ledger unchanged. Verified 51 API/domain tests, lint, type checks, production build and the focused recurring browser journey.

## Recurring merchant date templates

Bills & Income merchant matching accepts one safe `{date}` placeholder between fixed words, such as `Electronic Deposit {date} Samsara Networks`. Estimated income with this explicit pattern can vary in amount while still requiring account, sign, date proximity, and a unique match. Exact matching remains the default. Verified with synthetic date/amount/merchant/ambiguity tests.
