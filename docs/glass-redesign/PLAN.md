# Glass redesign: home and product pages

Plan and handoff for a new chat. Read this and `AGENTS.md` first. Delete this folder in the PR that finishes the work.

## What Bilal chose

"Glass": dark, modern, minimal, techy. The product fills the screen, with a frosted dark panel over it and ice-blue buttons. On the product page the photo sits on a **soft blue** background (option D in the mockups).

Build it, don't mock it up again. This covers the home and product pages only. The create page and loading screens come later and have no mockup yet.

## Mockups (390 x 844, open in a browser)

- `home.html`
- `product-hoodie.html`, `product-t-shirt.html`
- `hero-hoodie.webp`: the home photo with its background already removed. Move it to `public/`.

Copy exact colours, radii and gradients from these files. The font is Manrope. Prices, swatches and sizes in them are samples: use real data.

## Before building

1. **PR #378** (`feat/transparent-sizing-full-flow`) should merge first: it changes `ProductDetails.tsx`, the product page and layout, and the E2E tests. On 25 Dec its two paid-order tests in `tests/full-flow.spec.ts` were failing (GB T-shirt, US mug) and another session was working on it. Don't push to that branch without checking with Bilal. If it is still open, build on top of it and merge after it.
2. **Look at real Printify mockups** for every product, including white and light colours, front and back. The soft blue trick needs a white photo background. The repo doesn't confirm that every live photo has one.

## Home page

- Full-screen hero: photo, headline, prompt box, "Make my design", "Free to design. Delivery included."
- The button opens `/create` with the prompt filled in (`/create?country=..&prompt=..` already works). Don't generate from the home page: `/create` holds the style options and blocked-prompt message.
- Below it: the examples (`lib/examples.ts`), what we print on, and the support email.
- Remove "Something Wrong?" from under the main button. Put "Help" (to `/support`) in the header.
- Drop the ninja example: its headband looks like the one from Naruto. Reword the mug prompt, "A child playing with fire", but keep it true to the picture.

## Product page

- Photo on soft blue using `mix-blend-mode: multiply`, so the white background disappears with no cut-out. Nothing between the photo and the blue may create its own stacking context, or the blend stops working (opacity, transform, filter, z-index). The carousel uses transforms, so test this early: the simplest fix is to put the blue inside each slide.
- White and light colours: use the paler background, `#F6FAFD` to `#DCE9F4`. Photos without a white background: show them normally, no blend.
- Frosted panel: product name, price with "delivery included", colour, size, front/back, adjust, "Buy now".
- "Buy now" and the price must always be reachable without scrolling back up.
- Keep every existing feature: photo swiping, product switcher, edit prompt, regenerate, placement sliders, save for later, country picker, unavailable combinations, error messages, `ImageNotFound`.
- Colours: `ProductOption` values are only typed as `id` and `title`. Check whether the live response also has hex colours. If not, use a small name-to-hex map and show the name as text for unknown colours. There may be dozens, so the row must scroll.
- Products differ: mugs, posters, canvas and phone cases have other options, and some have no back. Use scrolling pills, or a dropdown for long lists.
- No size guide link, delivery date or returns promise unless there is a real page or fact behind it.

## Shared

- `app/layout.tsx` wraps pages in an `11/12` width, centred `main` and adds a white footer bar. Both need changing for full-screen pages. Check `/create`, `/image`, `/support` and `/payment/success` still look right.
- Remove `maximumScale: 1` and `userScalable: false`: they block pinch zoom.
- Put the Glass colours in `globals.css` and `tailwind.config.ts`, not inline.
- The site allows a system light theme today. Glass is dark only, so force dark.
- Design a desktop layout too: photo left, panel right.
- Text contrast at least 4.5:1, tap targets at least 44px, real labels on inputs and icon buttons.

## Tests that will need updating

- `tests/pages/home.spec.ts`: support email, and the count of "Browse products with this image" buttons.
- `tests/pages/create.spec.ts` and `tests/full-flow.spec.ts` (after #378): start from "Get started", and rely on "Buy now", the "Product Image" alt text and the price being its own text like `$20`.

Keep those names where they still make sense. Add tests for: the home prompt reaching `/create`, and the light-colour background.

## Done means

Lint, Prettier, build, Jest and Playwright pass; phone and desktop screenshots checked on the preview with a real order flow up to Stripe; `AGENTS.md` updated if needed; merged to `main` and live. No database changes are needed.
