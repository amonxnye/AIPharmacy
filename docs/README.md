# AIPharmacy documentation

Date: 2026-12-27. These documents were written from the code, not from older docs.

| File | Read it when you want to know |
| --- | --- |
| [STATUS.md](STATUS.md) | What is built, how far each part is, and which pull request added what |
| [SRS.md](SRS.md) | The requirements, each with an ID and a status that matches the code today |
| [IMPROVEMENTS.md](IMPROVEMENTS.md) | What to fix and add next, in priority order, plus a launch checklist |

## Where the code is

All work is on `main` as of 2027-01-01.

- PR #1 (merged 2026-08-07) is the base app.
- PR #2 (merged 2027-01-01, includes PR #3) added the webhook move to a Cloud Function, date fixes, Google sign-in, the new landing page and the full UI restyle.
- PR #5 (merged 2027-01-01) fixed the payment callback, checks who starts a payment, blocks sales for orgs with no active plan, hardened the ioTec webhook (amount check, constant-time signature check), fixed ESLint and the failing test files, and added a setup checklist, a real 7-day sales chart and a mobile menu.
- PR #4 added these docs.

## Older documents in the repo root

`SRS.md` (v2.1), `IMPLEMENTATION_PLAN.md`, `Develpoment.md`, `DEPLOYMENT.md`, `LOGIC_AUDIT_AND_FIXES.md` and the test guides are older. They mix targets with facts. The root `SRS.md` v2.1 is the long-term target spec. `docs/SRS.md` is the as-built spec. Where they differ about what exists today, trust `docs/`.
