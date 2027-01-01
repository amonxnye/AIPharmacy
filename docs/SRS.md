# AIPharmacy: Software Requirements Specification (as built)

Version 3.0 · Date: 2026-12-27 · Replaces the "current state" parts of root `SRS.md` v2.1. The root file stays as the long-term target.

Each requirement has an ID and a status:

- **Built** – in the code on `main`.
- **PR #2** – in the code only on the PR #2 branch.
- **PR #5** – in the code only on the PR #5 branch (draft, built on PR #2).
- **Partial** – built with a gap that is named.
- **Planned** – not built.

## 1. Introduction

### 1.1 Purpose
This document states what AIPharmacy must do, and marks what the code does today. Developers, testers and the owner use it to plan work.

### 1.2 Scope
AIPharmacy is a cloud SaaS for pharmacy businesses. It covers sign-up, outlets, staff, stock, sales at the counter, purchasing and the platform subscription. The first market is Uganda (UGX, mobile money).

### 1.3 Definitions
| Term | Meaning |
| --- | --- |
| Organization (org) | One pharmacy business. The tenant. |
| Outlet / branch | One physical shop of an organization. |
| Batch | One delivery of one product, with a batch number, expiry date, quantity, cost and selling price. |
| FEFO | First expiry, first out. Sell the batch that expires soonest. |
| PO / GRN | Purchase order / goods received note. |
| ioTec Pay | Ugandan payment provider used for the subscription. |

## 2. Overall description

### 2.1 Users and roles
| Role | Main tasks |
| --- | --- |
| Owner | Everything, including billing, outlets and staff. |
| Manager | Run outlets, staff, settings, stock and sales. |
| Pharmacist | Stock and sales. |
| Cashier | Sales only. |
| Inventory officer | Stock and procurement. |

### 2.2 Operating environment
- Web browser on desktop, tablet or phone. Must work on low-cost Android phones.
- Hosting: Firebase App Hosting (`apphosting.yaml`) and Cloud Functions in `us-central1`.
- Internet required. Offline use is planned, not built.

### 2.3 Constraints
- Firebase is the only backend. All tenant data lives under `organizations/{orgId}` in Firestore.
- Payment provider: ioTec Pay only.
- Price: UGX 100,000 per organization per month (hard-coded in `initiate-subscription/route.ts`).

## 3. Functional requirements

### 3.1 Accounts and sign-in
| ID | Requirement | Status |
| --- | --- | --- |
| AUTH-1 | A user can register with email and password and must verify the email. | Built |
| AUTH-2 | A user can log in and reset a forgotten password by email. | Built |
| AUTH-3 | A user can sign in with Google. | PR #2 |
| AUTH-4 | A user who belongs to more than one organization picks one after login. | Built |
| AUTH-5 | A user can turn on multi-factor sign-in. | Planned |
| AUTH-6 | An owner can end all sessions of one staff member. | Planned |
| AUTH-7 | Login attempts are rate limited. | Partial (Firebase Auth default limits only) |

### 3.2 Onboarding
| ID | Requirement | Status |
| --- | --- | --- |
| ONB-1 | A new user creates an organization (name, currency default UGX, tax rate default 18%). | Built |
| ONB-2 | The user then creates the first outlet. | Built |
| ONB-3 | The new organization can try the app before paying (free trial). | Planned (self-serve thread in progress) |
| ONB-4 | The user can load sample products or import a CSV of products. | Planned |

### 3.3 Outlets
| ID | Requirement | Status |
| --- | --- | --- |
| OUT-1 | Owner or manager can add, edit and delete outlets. | Built |
| OUT-2 | Staff choose the active outlet; stock and sales filter by it. | Built |

### 3.4 Staff and roles
| ID | Requirement | Status |
| --- | --- | --- |
| STF-1 | Owner or manager invites staff by email with a role and outlet. | Built |
| STF-2 | An invite link works once and expires after 7 days. A daily job marks old invites expired. | Built |
| STF-3 | Owner or manager can change a role, change outlets, revoke an invite or remove a member. | Built |
| STF-4 | A user cannot raise their own role. | Built (Firestore rule) |
| STF-5 | Each page shows only to the roles allowed to use it. | Partial (`/procurement` and `/subscription` show to all roles) |
| STF-6 | Every security-relevant action is written to an audit log. | Planned |

### 3.5 Inventory
| ID | Requirement | Status |
| --- | --- | --- |
| INV-1 | Add, edit and delete products (name, generic name, SKU, barcode, category, strength, form, pack size, maker, prescription flag). | Built |
| INV-2 | Add stock batches per outlet with batch number, expiry, quantity, cost and selling price. | Built |
| INV-3 | Show stock level per product and flag low stock and near expiry. | Built |
| INV-4 | Import products and stock from CSV. | Planned |
| INV-5 | Stock adjustments (damage, loss, count) with a reason. | Planned |
| INV-6 | Stock transfer between outlets. | Planned |

### 3.6 Point of sale
| ID | Requirement | Status |
| --- | --- | --- |
| POS-1 | Search products and add them to a cart. | Built |
| POS-2 | Apply the organization's tax rate and currency. | Built |
| POS-3 | On checkout, record the sale and take stock FEFO in one Firestore transaction. Fail the sale if stock is short. | Built |
| POS-4 | Record payment method: cash, mobile money or card. | Built (label only, no payment capture) |
| POS-5 | Show a receipt with a receipt number after the sale. | Built |
| POS-6 | Block sales when the subscription is not active, and offer renewal. | Built (UI). PR #5 adds the server rule and covers orgs that never paid. |
| POS-7 | Void or refund a sale and return the stock. | Planned (status values exist, no flow) |
| POS-8 | Scan barcodes to add items. | Planned |
| POS-9 | Keep selling when offline and sync later. | Planned |
| POS-10 | Warn about drug interactions in the cart. | Planned |

### 3.7 Procurement
| ID | Requirement | Status |
| --- | --- | --- |
| PRC-1 | Create purchase orders with auto numbers. | Built |
| PRC-2 | Record goods received against a PO, with auto GRN numbers. | Built |
| PRC-3 | Keep a supplier list with contacts. | Planned |
| PRC-4 | Suggest reorder quantities from sales history. | Planned |

### 3.8 Dashboard and reports
| ID | Requirement | Status |
| --- | --- | --- |
| DSH-1 | Show sales today (total and count), product count, low stock, expiring soon and recent sales. | Built |
| DSH-2 | Remove fake chart data. | PR #2 |
| DSH-3 | Show a 7-day sales trend from real sales. | PR #5 |
| DSH-4 | Show a setup checklist to new organizations (outlet, product, stock, plan, first sale, team). | PR #5 |
| RPT-1 | Sales report by date range, outlet, cashier and product. | Planned |
| RPT-2 | Export reports and data to CSV and PDF. | Planned |
| RPT-3 | Profit report (sales minus batch cost). | Planned |

### 3.9 Settings
| ID | Requirement | Status |
| --- | --- | --- |
| SET-1 | Owner or manager edits organization name, currency and tax rate. | Built |
| SET-2 | A user edits their own profile. | Built |

### 3.10 Subscription and billing
| ID | Requirement | Status |
| --- | --- | --- |
| BIL-1 | Owner starts a UGX 100,000 monthly payment through ioTec Pay. | Built |
| BIL-2 | A signed ioTec webhook activates the plan for one month. | PR #5 – handler is the Cloud Function (PR #2); PR #5 points payments at it. Not yet tested with a live payment. |
| BIL-3 | The payment start API checks the caller's Firebase token and that the caller is an active owner or manager of the org. | PR #5 |
| BIL-4 | The webhook is idempotent, checks the amount and extends from the current end date. | PR #5, mostly (skips a repeat of the last payment, requires UGX 100,000, extends from the end date; only the last payment id is remembered) |
| BIL-5 | Every page, not only POS, respects an expired plan. | Partial (PR #5: Firestore rule blocks new sales without an active plan; other pages stay open) |
| BIL-6 | Send renewal reminders before the plan ends. | Planned |
| BIL-7 | Invoices and receipts for the subscription. | Planned |

## 4. Interfaces

| Interface | Detail |
| --- | --- |
| `POST /api/payments/initiate-subscription` | Next.js route. Calls ioTec `POST /payments/create`. Env: `IOTEC_CLIENT_ID`, `IOTEC_SECRET`, `IOTEC_API_URL`, `NEXT_PUBLIC_APP_URL`. PR #5 adds Firebase Admin auth and `IOTEC_WEBHOOK_URL` (defaults to the Cloud Function URL). |
| `POST /api/webhooks/iotec-payment` | `main`: writes subscription via Firestore REST. PR #2: returns 410 Gone. |
| Cloud Function `handleIoTecPaymentWebhook` | PR #2. HTTP. Checks HMAC-SHA256 in `x-iotec-signature`, writes `organizations/{orgId}/subscription/{orgId}`. |
| Cloud Function `sendInviteEmail` | Callable. Sends invite email with nodemailer over Gmail. |
| Cloud Function `expireOldInvitations` | Scheduled daily. |

## 5. Data model (Firestore)

```
users/{uid}                              global profile + memberships
inviteTokens/{token}                     public lookup for invite links
organizations/{orgId}                    name, currency, taxRate, owner
  branches/{branchId}
  products/{productId}
  stock/{batchId}                        per-outlet batches
  sales/{saleId}                         items, subtotal, tax, total, paymentMethod, status, receiptNumber
  users/{uid}                            org membership + role
  invites/{inviteId}
  subscription/{orgId}                   startDate, endDate, status, paymentReference
  payment_transactions/{txId}
  purchase_orders/{poId}
  goods_receipts/{grnId}
```

Rules (`firestore.rules`, 176 lines) allow access only to members of the org, and check roles on writes.

## 6. Non-functional requirements

| ID | Requirement | Status |
| --- | --- | --- |
| NFR-1 | One tenant can never read another tenant's data. | Built (rules); no automated rules tests |
| NFR-2 | Pages load in under 3 s on a mid-range Android phone on 3G. | Not measured |
| NFR-3 | Money is stored as integers in the minor unit. | Planned (floats today) |
| NFR-4 | Secrets are never in the frontend or in git. | Built for ioTec; check `.env` history before launch |
| NFR-5 | Errors do not show stack traces or internal messages to users. | Partial (`ErrorBoundary` shows a calm message, but also the raw `error.message` in a details panel) |
| NFR-6 | Errors are tracked centrally. | Planned |
| NFR-7 | Daily database backups with a tested restore. | Planned |
| NFR-8 | Lint, type check and tests run on every pull request. | Partial (PR #5 makes lint and all tests run; no `.github/workflows` yet) |
| NFR-9 | WCAG 2.1 AA for main flows. | Partial (some ARIA work on PR #2; PR #5 adds a mobile menu) |
| NFR-10 | Dates and the "today" boundary use the organization's time zone. | Partial (PR #2 normalises to end of day in server time) |
