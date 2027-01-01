# AIPharmacy: status report

Date: 2026-12-27. Checked against the code on `main` (`850c183`), the PR #2 branch `claude/software-review-usecases-7dpe7r` (`0117b0a`, last commit 2026-10-31) and the PR #5 branch `claude/project-thread-5w49c0` (`8c14024`, draft, based on PR #2).

## 1. Summary

- AIPharmacy is a multi-tenant web app for pharmacy businesses. One organization runs many outlets. Each organization sees only its own data.
- Stack: Next.js 15.5, React 19, TypeScript, Tailwind CSS 3, Firebase Auth, Firestore, and Cloud Functions (1st gen).
- The core shop loop works: sign up, create an organization and outlet, add products and stock, sell at the POS, see the dashboard.
- Billing is UGX 100,000 per month through ioTec Pay (mobile money). **On `main` and PR #2 the payment-to-activation path is broken** (see section 5, item 1). PR #5 fixes it in code, but it is not merged and has not been tested with a real ioTec payment.
- Overall estimate: **about 60% of an MVP that can take paying customers on `main` + PR #2, and about 70% once PR #5 merges.** About 35% (40% with PR #5) of the full product in the root `SRS.md` v2.1. These are judgement figures, based on the module table below.
- The newest code is on the PR #5 branch, which sits on top of PR #2. Neither is on `main`. The live app is built from whichever branch is deployed; this was not checked.

## 2. What is on `main`, on PR #2 and on PR #5

| Area | On `main` | Only on PR #2 branch | Added by PR #5 (not merged) |
| --- | --- | --- | --- |
| Email sign-up, login, password reset, invite accept, org picker | Yes | Better error messages | |
| Google sign-in | No | Yes (`AuthContext.tsx`, login and register pages) | |
| Onboarding (organization, then first outlet) | Yes | Restyle | Setup checklist on the dashboard (outlet, product, stock, plan, first sale, team) |
| POS with FEFO stock deduction in one Firestore transaction | Yes | Restyle | Blocks checkout when the org has no plan; links to add outlet or products when empty |
| Receipt modal after a sale | Yes | Restyle | |
| Inventory (products, stock batches, low-stock and expiry flags) | Yes | Restyle | |
| Procurement (purchase orders, goods receipts) | Yes | Restyle | |
| Outlets, staff invites, roles, settings | Yes | Restyle | |
| Dashboard | Yes, with a hard-coded fake sales chart | Fake chart removed; "Sales Today" is the main metric | Real 7-day sales chart |
| Subscription page and ioTec payment start | Yes | Date fix (end of day) | Verifies the Firebase token; only an active owner or manager of the org may pay; callback goes to the Cloud Function |
| ioTec webhook | Next.js route `/api/webhooks/iotec-payment` | Moved to Cloud Function `handleIoTecPaymentWebhook`; the Next.js route now returns 410 Gone | Skips a repeat of the last payment; early renewal extends from the current end date; reads org id from `merchant_reference` if needed |
| Expired-plan block | POS page only (UI) | POS page only (UI) | Firestore rule: a sale can be created only with an active, unexpired plan |
| Landing page | Old | New design | Shorter |
| House UI style (warm neutrals, one teal accent, 4px grid) | No | Yes, all pages | Calm sidebar; mobile drawer menu |

To get everything onto `main`, merge PR #2 and PR #5. That is the owner's decision.

## 3. Progress by module

Status key: **Done** = works end to end in code. **Partial** = works but has gaps. **Missing** = not built.

| Module | Status | Notes |
| --- | --- | --- |
| Sign-up and login | Done | Email + password, email verification, reset. Google on PR #2. No MFA. |
| Organizations and tenancy | Done | Data lives under `organizations/{orgId}`; Firestore rules check membership. |
| Onboarding | Done | Two steps. No sample data, no guided tour. |
| Outlets (branches) | Done | Add, edit, delete. |
| Staff and roles | Done | 5 roles. 7-day invite tokens. Email sent through Gmail SMTP (nodemailer). |
| Role checks | Partial | Rules and UI both check roles. `/procurement` and `/subscription` are not in `PAGE_ROLES`, so every role sees them in the menu (rules still block writes). |
| Inventory | Done | Products, batches with cost and selling price, expiry. No CSV import. |
| POS | Partial | Search, cart, tax, payment method (cash, mobile money, card as a label), receipt. No void or refund flow, though the `Sale` type has those statuses. No barcode scanner flow. No offline mode. |
| Procurement | Partial | Purchase orders and goods receipts with numbers (PO-, GRN-). No supplier list as its own record. |
| Dashboard | Partial | Sales today, product count, low stock, expiring soon, recent sales. PR #5 adds a 7-day trend and a setup checklist. No date range. |
| Reports and export | Missing | No sales report, no CSV or PDF export. |
| Subscription billing | Partial | Broken on `main` and PR #2. PR #5 fixes the callback, caller check and sale block; PR #5 also checks the amount and compares signatures in constant time. Full-history idempotency still missing. |
| Audit log | Missing | |
| AI features (forecasts, drug interactions) | Missing | The name says AI; no AI code exists yet. |
| Notifications (low stock, expiry, renewal) | Missing | Only invite emails exist. A daily job expires old invites. |

## 4. Quality checks run on 2026-12-27

| Check | PR #2 branch | PR #5 branch |
| --- | --- | --- |
| `npm ci --legacy-peer-deps` | Passes | Passes |
| `npx tsc --noEmit` | Passes | Passes |
| `npx jest` | 56 of 56 tests pass, but 2 of 5 suites fail to load (Firebase Analytics in jsdom) | 77 of 77 tests pass, 7 of 7 suites load |
| `npx eslint src` | Crashes (`nextVitals is not iterable`) | Runs: 0 errors, 16 warnings |
| Tests cover | Subscription and payment logic only | Adds sales trend and setup steps. Still no tests for POS, stock, roles or rules. |

There is still no CI workflow, so none of these run on pull requests.

## 5. Known problems, highest risk first

Scores: frequency (1–10) × severity (1–10).

1. **Payments never activate a plan (9 × 10 = 90). Fixed in PR #5, not merged.** `src/app/api/payments/initiate-subscription/route.ts` tells ioTec to call `/api/webhooks/iotec-payment`. On PR #2 that route returns 410 Gone. On `main` that route writes to Firestore over REST with a `FIREBASE_ADMIN_TOKEN` env var, a short-lived token that PR #2 removed for being unreliable. The working handler is the Cloud Function, but nothing sends ioTec there.
2. **Payment start does not check who is calling (6 × 8 = 48). Fixed in PR #5, not merged.** The same route checks only that an `Authorization: Bearer` header exists. It does not verify the Firebase token or check that the caller belongs to `organizationId`.
3. **Webhook is not safe to repeat (5 × 7 = 35). Mostly fixed in PR #5, not merged.** PR #5 skips a repeat of the most recent payment, extends early renewals from the current end date, turns a plan on only for a UGX 100,000 payment, and compares signatures in constant time. Still open: it only remembers the last payment id (an old retry that arrives after a newer payment would add a month), and the `amount`/`currency` field names are not yet confirmed against a real ioTec callback.
4. **Plan gate only on POS (7 × 5 = 35). Partly fixed in PR #5.** PR #5 adds a Firestore rule so no sale can be saved without an active plan. Other pages still work with an expired plan; decide if that is wanted (read-only access after expiry is a common choice).
5. **Invite email through personal Gmail SMTP (6 × 5 = 30).** Gmail limits sends and these mails can land in spam.
6. **`functions.config()` is deprecated (10 × 6 = 60, on a deadline).** Google is retiring it; the shutdown date reported is March 2027. `functions/src/index.ts` reads the invite-email Gmail credentials from it, with an env-var fallback. (The ioTec secret already comes from `process.env`.)
7. **Money stored as floating-point numbers (4 × 5 = 20).** Prices and totals are JS numbers. UGX has no minor unit, so risk is low today, but it grows with other currencies.
8. **Lint broken and 2 test suites fail to load (10 × 3 = 30). Fixed in PR #5, not merged.** There is still no CI workflow.
9. **Stray `web/` folder and repo-root `out/` build folder (2 × 2 = 4).** File an issue; no code change needed now.

## 6. What "done" for launch needs

See [IMPROVEMENTS.md](IMPROVEMENTS.md). In short: merge PR #2 and PR #5, test one real ioTec payment end to end, keep every processed payment id in the webhook, move email to a transactional provider, add CI, and add a sales report with CSV export.
