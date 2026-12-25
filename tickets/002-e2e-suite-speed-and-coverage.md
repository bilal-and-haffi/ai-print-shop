# 002 - Make the Playwright suite fit comfortably in CI

**Status:** open · **Priority:** medium

## Background

The old `tests/happy-path.spec.ts` ran a full Stripe checkout for every enabled product
in GB and US (8 + 8 = 16 checkouts) on a single worker against `npm run dev`.
Before 13 Dec 2026 a failing upload made each test hang for 90 s with 2 retries,
so the job hit its 30 minute limit and was cancelled with no report.

Done on 13 Dec 2026:

- `tests/helpers/imageFlow.ts`: fail fast when `/image` shows its error page,
  skip image flows (with a reason) when Printify rejects the token.
- CI retries reduced from 2 to 1.
- Country is mocked via `/api/country` (the old `ipapi.co` mock no longer did anything).

Done on 25 Dec 2026:

- One full purchase in GB and one in US; every other product is checked up to Stripe.
- Test payments never create a Printify order.
- Screenshots of every step are uploaded and printed to the log.

## Still to do

- Run against `next build && next start` instead of `next dev` (dev compiles each
  route on first hit, which adds minutes).
- Decide whether the explicit/copyright alert tests should call the real AI model
  (costs a fraction of a cent, can be flaky) or mock `checkPromptForIssues`.
