# AIPharmacy: improvements

Date: 2026-12-27. Priority order. Each item names the file to change and how to check it is done.

Scope note: this list covers fixes and missing basics. The user-journey and self-serve work is being done in a separate thread. Future features, revenue and promotion are in a separate plan.

Score = frequency (1–10) × severity (1–10). A score of 5 or more is worth fixing; less than 5 is filed as an issue.

## P0: must fix before taking money

| # | Improvement | Score | Where | Done when |
| --- | --- | --- | --- | --- |
| 1 | ✅ PR #5 (not merged). Send ioTec webhooks to the Cloud Function `handleIoTecPaymentWebhook`, not to `/api/webhooks/iotec-payment`. | 90 | `src/app/api/payments/initiate-subscription/route.ts` (`webhook_url`) | A sandbox payment turns the plan active with no manual step. |
| 2 | ✅ PR #5 (not merged). Verify the Firebase ID token in the payment start route and check that the user is owner of `organizationId`. | 48 | same route, use `firebase-admin` `verifyIdToken` | A request with a fake token or another org's id gets 401/403. |
| 3 | Mostly in PR #5 (not merged): repeat of last payment skipped, extends from end date, only a UGX 100,000 payment activates, constant-time signature check. Still to do: keep every processed `transaction_id`, and confirm ioTec's real field names for `amount` and `currency`. | 35 | `functions/src/index.ts` | Unit tests for: repeat delivery, wrong amount, bad signature, early renewal. |
| 4 | Merge PR #2 and PR #5 so the payment fixes, Google sign-in and new UI reach `main`. Then test one real ioTec payment. | 60 | GitHub | `main` contains `0117b0a` and `8c14024`; a live payment activates a plan. Owner decides. |
| 5 | Move off `functions.config()` to Firebase params / Secret Manager. | 60 | `functions/src/index.ts` | `firebase deploy --only functions` works with no runtime config. |

## P1: needed for a trustworthy product

| # | Improvement | Score | Where | Done when |
| --- | --- | --- | --- | --- |
| 6 | Partly in PR #5 (Firestore rule blocks sales without a plan). Decide what other pages do after expiry (for example read-only), then add a clear renew screen. | 35 | `ProtectedRoute.tsx` or `OrganizationContext.tsx` | Expired org sees the renew screen on every page; billing page stays reachable. |
| 7 | ESLint and the 2 failing test suites fixed in PR #5. Still to do: a GitHub Actions workflow for type check, lint and tests. | 30 | `eslint.config.mjs`, `jest.setup.js` (mock `firebase/analytics`), `.github/workflows/ci.yml` | CI green on a PR. |
| 8 | Send invite and system email through a transactional provider with SPF, DKIM and DMARC. | 30 | `functions/src/index.ts` | Invite reaches Gmail inbox, not spam. |
| 9 | Add `/procurement` and `/subscription` to `PAGE_ROLES`. | 24 | `src/components/RoleGuard.tsx` | Cashier does not see them in the menu. |
| 10 | Void and refund a sale, return stock to the batch, record who did it. | 30 | `salesService.ts`, `pos/page.tsx` | Refund test restores batch quantity. |
| 11 | Sales report by date range with CSV export. | 42 | new `/reports` page | Owner downloads last month's sales as CSV. |
| 12 | Firestore rules tests with the emulator (tenant A cannot read tenant B). | 30 | new `src/__tests__/rules/` | Test fails if a rule is loosened. |
| 13 | Hide raw `error.message` from users; send it to error tracking (for example Sentry) instead. | 20 | `ErrorBoundary.tsx` | No internal text on screen; error shows in the tracker. |
| 14 | Store money as integers in minor units. | 20 | product, batch, sale types and services | Totals match to the unit in tests. |

## P2: growth and polish

| # | Improvement | Done when |
| --- | --- | --- |
| 15 | CSV import for products and opening stock. | A 500-row file imports with row-level errors shown. |
| 16 | Supplier records; link POs to suppliers. | PO form picks a supplier from a list. |
| 17 | Stock adjustments and transfers between outlets. | Each move has a reason and user. |
| 18 | Low-stock, expiry and renewal reminders (email or SMS). | Owner gets a daily digest. |
| 19 | Audit log for role changes, refunds, deletes and billing. | Owner can view and export it. |
| 20 | Barcode scanning at POS (camera or USB scanner). | Scan adds the item to the cart. |
| 21 | Offline POS with later sync (Firestore offline persistence first). | A sale made offline appears after reconnect. |
| 22 | Use the org's time zone for "today" and reports. | Sales at 23:30 Kampala count on the right day. |
| 23 | Replace Tailwind `gray` with warm `stone` to match the house style. | No `gray-` classes left in `src/app`. |

## Filed as issues, not fixed now (score under 5)

- Stray `web/` folder and committed `out/` build output.
- Root doc name typo `Develpoment.md`.
- README install steps say `cd AIPharmacy/web`; the app is at the repo root.

## Launch checklist (owner's list, with current state)

| Item | State |
| --- | --- |
| No API keys in frontend or git | ioTec keys are server-only. Firebase web config is public by design. Check git history before launch. |
| Rotate any committed key | Not checked |
| Rate limiting | Firebase Auth defaults only; none on API routes |
| Auth on every route | Payment start route: fixed in PR #5 (item 2) |
| Database rules: users see only their own org | Yes, not tested (item 12) |
| Server-side validation | Partial (`sanitize.ts`, rules); payment route no |
| Spending cap on cloud provider | Not set; add a Google Cloud budget alert |
| No stack traces in errors | Partial (item 13) |
| Error tracking | No (item 13) |
| Backups and tested restore | No; turn on Firestore point-in-time recovery and scheduled exports |
| 404 and 500 pages | Default Next.js pages; add styled ones |
| Works on a cheap Android phone | Not measured |
| Under 3 s load | Not measured; run Lighthouse on a mid-range phone profile |
| Meta tags and OG image | Title and description only; no Open Graph image |
| Privacy policy and terms | Missing |
| Analytics for drop-off | Firebase Analytics is initialised; no funnel events |
| Sign-up, payment and reset tested end to end | Sign-up and reset: manual only. Payment: broken on `main`; fixed in PR #5 but not tested live |
| Email not in spam | No (item 8) |
| Contact channel for users | Not in app |
| Rollback plan | Firebase App Hosting keeps rollouts; write the steps down |
