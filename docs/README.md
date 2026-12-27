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
- Work in progress: a separate thread ("Make AIPharmacy polished and self-serve") is changing the app now (polish, user journey, self-serve sign-up). At the time of writing it had not pushed a branch. These docs do not describe that work as done.

## Older documents in the repo root

`SRS.md` (v2.1), `IMPLEMENTATION_PLAN.md`, `Develpoment.md`, `DEPLOYMENT.md`, `LOGIC_AUDIT_AND_FIXES.md` and the test guides are older. They mix targets with facts. The root `SRS.md` v2.1 is the long-term target spec. `docs/SRS.md` is the as-built spec. Where they differ about what exists today, trust `docs/`.
