# 001 - Printify token stored in Vercel is rejected (401)

**Status:** open · **Owner:** Bilal · **Blocks:** image creation on the live site, 19 Playwright tests

## What is wrong
Every `/image/...` page load fails on the preview deployment with:

```
Printify POST /v1/uploads/images.json failed with 401: {"error":"Unauthenticated"}
```

The `PRINTIFY_API_TOKEN` value in Vercel (one entry for Production, Preview and
Development, last edited 13 Dec 2026) is being rejected by Printify. The copy in
the GitHub secret `PRINTIFY_API_TOKEN` works: the `unit-tests` job calls Printify
with it and passes. So the Vercel copy was most likely pasted with extra
characters (quotes, `Bearer ` prefix, a space or newline) or is an older token.

Production uses the same entry, so customers cannot create images until this is fixed.

## How to fix
1. Printify → My profile → Connections → generate a token (scopes: shops, catalog, products, orders, uploads).
2. Vercel → ai-print-shop → Settings → Environment Variables → `PRINTIFY_API_TOKEN`
   → Edit → paste only the token (no quotes, no `Bearer`) → all three environments → Save.
3. Put the same value in GitHub → Settings → Secrets → Actions → `PRINTIFY_API_TOKEN`.
4. Redeploy (or push any commit).

## How to check it is fixed
- Open https://www.ai-print-shop.com, create an image with any prompt: you should reach the product page.
- In the PR's `playwright-tests` log the line
  `Printify rejected the app's token ... skipping image flow tests` disappears and
  the happy-path / product / create "Additional Options" tests run instead of being skipped.
