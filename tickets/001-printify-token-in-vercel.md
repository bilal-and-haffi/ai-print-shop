# 001 - Printify token stored in Vercel is rejected (401)

**Status:** fixed · **Owner:** Bilal

## What happened

- 13 Dec 2026, up to 22:58 UTC: Printify rejected the token with 401 and customers
  could not create images.
- 13 Dec 2026, 23:36 UTC: `PRINTIFY_API_TOKEN` was replaced in Vercel and stored as
  a **sensitive** variable. The GitHub secret of the same name works too.
- 25 Dec 2026: checked on the production deployment. Printify accepts the token.

## Why Playwright still skipped 19 tests

`vercel env pull` cannot read sensitive variables, so CI got an empty token and the
image flow tests skipped silently. The workflow now takes `PRINTIFY_API_TOKEN` from
the GitHub secret, and an empty token logs its own warning.

The 16 happy-path checkout tests stay off unless `E2E_ALLOW_CHECKOUT=true`, because
their webhook creates orders in the Printify shop. See ticket 002.

## Replacing the token

It lives in two places. Change both, then redeploy:

1. Vercel environment variable `PRINTIFY_API_TOKEN` (all environments).
2. GitHub Actions secret `PRINTIFY_API_TOKEN`.

To check it without printing it, open an example from the homepage. If the product
page loads, Printify accepted the token.
