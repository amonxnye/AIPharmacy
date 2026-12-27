# AIPharmacy documentation

Date: 2026-12-27. These documents were written from the code, not from older docs.

| File | Read it when you want to know |
| --- | --- |
| [STATUS.md](STATUS.md) | What is built, how far each part is, and what is on `main` versus the open PR #2 branch |
| [SRS.md](SRS.md) | The requirements, each with an ID and a status that matches the code today |
| [IMPROVEMENTS.md](IMPROVEMENTS.md) | What to fix and add next, in priority order, plus a launch checklist |

## Where the code is

- `main` (commit `850c183`, 2026-08-07 merge of PR #1) is the base app.
- PR #2 (draft, branch `claude/software-review-usecases-7dpe7r`, head `0117b0a`) holds newer work: the webhook move to a Cloud Function, date fixes, Google sign-in, the new landing page and the full UI restyle (PR #3 was merged into this branch). It is **not on `main`**.
- PR #5 (draft, branch `claude/project-thread-5w49c0`, head `8c14024`) is built **on top of the PR #2 branch**. It fixes the payment callback, checks who starts a payment, blocks sales for orgs with no active plan, hardens the ioTec webhook (amount check, constant-time signature check), fixes ESLint and the failing test files, and adds a setup checklist, a real 7-day sales chart and a mobile menu. It is **not merged** anywhere yet. The docs mark these items "PR #5".
- Merge order: PR #2 into `main`, then PR #5 (or PR #5 into the PR #2 branch first, then PR #2). Both need the owner's decision.

## Older documents in the repo root

`SRS.md` (v2.1), `IMPLEMENTATION_PLAN.md`, `Develpoment.md`, `DEPLOYMENT.md`, `LOGIC_AUDIT_AND_FIXES.md` and the test guides are older. They mix targets with facts. The root `SRS.md` v2.1 is the long-term target spec. `docs/SRS.md` is the as-built spec. Where they differ about what exists today, trust `docs/`.
