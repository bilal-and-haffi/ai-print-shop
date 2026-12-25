# 002 - Make the Playwright suite fit comfortably in CI

**Status:** open · **Priority:** medium

## Background

`tests/happy-path.spec.ts` runs a full Stripe checkout for every enabled product
in GB and US (8 + 8 = 16 checkouts) on a single worker against `npm run dev`.
Before 13 Dec 2026 a failing upload made each test hang for 90 s with 2 retries,
so the job hit its 30 minute limit and was cancelled with no report.

Done on 13 Dec 2026:

- `tests/helpers/imageFlow.ts`: fail fast when `/image` shows its error page,
  skip image flows (with a reason) when Printify rejects the token.
- CI retries reduced from 2 to 1.
- Country is mocked via `/api/country` (the old `ipapi.co` mock no longer did anything).

## Still to do

- Checkout tests are off by default (`E2E_ALLOW_CHECKOUT=true` turns them on): the
  webhook creates a Printify order per test. Stub order creation outside production
  so they can run on every PR again.
- Buy one GB and one US product per run (e.g. the cheapest) and cover the rest
  with a lighter "product page renders and Buy now opens Stripe" test.
- Run against `next build && next start` instead of `next dev` (dev compiles each
  route on first hit, which adds minutes).
- Upload the Playwright HTML report as a workflow artifact so failures can be read.
- Decide whether the explicit/copyright alert tests should call the real AI model
  (costs a fraction of a cent, can be flaky) or mock `checkPromptForIssues`.
