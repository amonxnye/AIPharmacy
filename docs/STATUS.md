# AIPharmacy: status report

Date: 2026-12-27. Checked against the code on `main` (`850c183`) and on the PR #2 branch `claude/software-review-usecases-7dpe7r` (`0117b0a`, last commit 2026-10-31).

## 1. Summary

- AIPharmacy is a multi-tenant web app for pharmacy businesses. One organization runs many outlets. Each organization sees only its own data.
- Stack: Next.js 15.5, React 19, TypeScript, Tailwind CSS 3, Firebase Auth, Firestore, and Cloud Functions (1st gen).
- The core shop loop works: sign up, create an organization and outlet, add products and stock, sell at the POS, see the dashboard.
- Billing is UGX 100,000 per month through ioTec Pay (mobile money). **The payment-to-activation path is broken** (see section 5, item 1). No customer can pay and get activated without manual work.
- Overall estimate: **about 60% of an MVP that can take paying customers**, and about 35% of the full product in the root `SRS.md` v2.1. These are judgement figures, based on the module table below.
- The newest code is on the PR #2 branch, not on `main`. The live app is built from whichever branch is deployed; this was not checked.

## 2. What is on `main` and what is only on PR #2

| Area | On `main` | Only on PR #2 branch |
| --- | --- | --- |
| Email sign-up, login, password reset, invite accept, org picker | Yes | Better error messages |
| Google sign-in | No | Yes (`AuthContext.tsx`, login and register pages) |
| Onboarding (organization, then first outlet) | Yes | Restyle |
| POS with FEFO stock deduction in one Firestore transaction | Yes | Restyle |
| Receipt modal after a sale | Yes | Restyle |
| Inventory (products, stock batches, low-stock and expiry flags) | Yes | Restyle |
| Procurement (purchase orders, goods receipts) | Yes | Restyle |
| Outlets, staff invites, roles, settings | Yes | Restyle |
| Dashboard | Yes, with a hard-coded fake sales chart | Fake chart removed; "Sales Today" is the main metric |
| Subscription page and ioTec payment start | Yes | Date fix (end of day) |
| ioTec webhook | Next.js route `/api/webhooks/iotec-payment` | Moved to Cloud Function `handleIoTecPaymentWebhook`; the Next.js route now returns 410 Gone |
| Landing page | Old | New design |
| House UI style (warm neutrals, one teal accent, 4px grid) | No | Yes, all pages |

To get everything onto `main`, merge PR #2. That is the owner's decision.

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
| Dashboard | Partial | Sales today, product count, low stock, expiring soon, recent sales. No date range or trend. |
| Reports and export | Missing | No sales report, no CSV or PDF export. |
| Subscription billing | Partial, broken | See section 5. Only the POS page checks for an active plan. |
| Audit log | Missing | |
| AI features (forecasts, drug interactions) | Missing | The name says AI; no AI code exists yet. |
| Notifications (low stock, expiry, renewal) | Missing | Only invite emails exist. A daily job expires old invites. |

## 4. Quality checks run on 2026-12-27 (PR #2 branch)

| Check | Result |
| --- | --- |
| `npm ci --legacy-peer-deps` | Passes |
| `npx tsc --noEmit` | Passes, no type errors |
| `npx jest` | 56 of 56 tests pass, but 2 of 5 test suites fail to load (Firebase Analytics starts in the jsdom test setup) |
| `npx eslint src` | Crashes (`nextVitals is not iterable` in `eslint.config.mjs`) |
| Tests cover | Subscription and payment logic only. No tests for POS, stock, roles or rules. |

## 5. Known problems, highest risk first

Scores: frequency (1–10) × severity (1–10).

1. **Payments never activate a plan (9 × 10 = 90).** `src/app/api/payments/initiate-subscription/route.ts` tells ioTec to call `/api/webhooks/iotec-payment`. On PR #2 that route returns 410 Gone. On `main` that route writes to Firestore over REST with a `FIREBASE_ADMIN_TOKEN` env var, a short-lived token that PR #2 removed for being unreliable. The working handler is the Cloud Function, but nothing sends ioTec there.
2. **Payment start does not check who is calling (6 × 8 = 48).** The same route checks only that an `Authorization: Bearer` header exists. It does not verify the Firebase token or check that the caller belongs to `organizationId`.
3. **Webhook is not safe to repeat (5 × 7 = 35).** It has no idempotency check, does not check the amount paid, compares signatures with `!==` (not constant time), and resets the end date from today, so an early renewal loses the days left.
4. **Plan gate only on POS (7 × 5 = 35).** Other pages work with an expired plan.
5. **Invite email through personal Gmail SMTP (6 × 5 = 30).** Gmail limits sends and these mails can land in spam.
6. **`functions.config()` is deprecated (10 × 6 = 60, on a deadline).** Google is retiring it; the shutdown date reported is March 2027. `functions/src/index.ts` reads the invite-email Gmail credentials from it, with an env-var fallback. (The ioTec secret already comes from `process.env`.)
7. **Money stored as floating-point numbers (4 × 5 = 20).** Prices and totals are JS numbers. UGX has no minor unit, so risk is low today, but it grows with other currencies.
8. **Lint broken and 2 test suites fail to load (10 × 3 = 30).** CI cannot gate merges.
9. **Stray `web/` folder and repo-root `out/` build folder (2 × 2 = 4).** File an issue; no code change needed now.

## 6. What "done" for launch needs

See [IMPROVEMENTS.md](IMPROVEMENTS.md). In short: fix the payment path (items 1–3), merge PR #2, gate the whole app on an active plan, move email to a transactional provider, fix lint and tests, and add a sales report with CSV export.
