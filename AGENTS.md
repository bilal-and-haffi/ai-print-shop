# AGENTS.md

**AI Print Shop** (https://www.ai-print-shop.com): describe a design, AI generates it, mock it up on a product, pay with Stripe, Printify prints and ships. Built with Haffi. README.md is the public overview; this file is for agents. Keep it current: when a change makes anything here wrong, update it in the same commit.

Next.js 15, React, TypeScript, Tailwind, Vercel AI SDK + AI Gateway (Gemini, plus OpenAI for transparent images only), Printify, Stripe, Resend, Vercel Postgres (Drizzle), Jest, Playwright.

## Where things live

- `app/`: pages and API routes (`app/api/webhooks/pi_success` is the Stripe webhook, the only path that sends an order to Printify).
- `app/payment/success`: finds the order by Stripe session id, never by our order number, which anyone could guess. The webhook sends the order emails, not this page.
- `lib/`: pricing (profit check per variant), currency, AI prompt screening and image models, Printify and Stripe clients, email.
- `lib/printify/shipping/`: delivery cost per variant, always Printify's standard rate, matching `shipping_method: 1` in the webhook. Change both together.
- `lib/ai/models.ts`: every AI model. Gemini does prompt screening and normal images. OpenAI is used only for transparent backgrounds, which Bilal agreed to on 25 Dec 2026. Ask him before using it for anything else.
- `components/PageShell.tsx`: header, centred column and footer. The home and product pages are full-screen and don't use it, so a new route needs a `layout.tsx` that exports it.
- `db/`: Drizzle schema and config. `tickets/`: open issues, one file each. `docs/`: diagrams and API notes.

## Commands

```bash
npm run setup        # install, pull env vars from Vercel, push the DB schema
npm run dev          # Next dev server + Stripe webhook forwarding
npm run lint:check
npm run fmt:check    # Prettier
npm test             # Jest
npm run build
npm run e2e:headless # Playwright
```

CI (`.github/workflows/`) runs lint, Prettier, build, Jest and Playwright on PRs to `main`. Run lint, fmt, test and build before committing.

### Checking the whole flow

`tests/full-flow.spec.ts` runs on every PR: prompt with AI image, product, Stripe test payment, confirmation, plus every product in GB and US. To look at what a customer sees:

```bash
scripts/get-e2e-screenshots.sh <playwright-run-id>   # writes e2e-screenshots/sheet-N.jpg
```

- The same screenshots, full size, are in the run's `e2e-screenshots` artifact.
- An order paid with Stripe test money (`livemode: false`) never reaches Printify. Keep it that way: the shop's approval settings could print it.
- Automated browsers can't use the live site: BotID blocks them on purpose. Check that by hand after a risky change.

## Deploys

Vercel's Hobby plan allows 100 deployments a day, shared by every project on the `bilal-and-haffi` team, and every push to a branch uses one. Once they are used up, nothing reaches production for up to 24 hours, so batch commits before pushing. `docs/*` and `dependabot/*` branches skip previews (`vercel.json`): rely on CI for them, and use another branch name for anything that needs a preview.

## Working with the owner

Applies to any agent (Claude Code, Antigravity, others). The owner works from a phone.

- **Questions:** multiple choice, up to 4 per round, more rounds if needed. "Grill me" always means grill, even on a plain question: answer it first, then ask.
- **Make vs discuss:** "make / change X" means build it and ship it. If we're only discussing an idea, show mockups before building.
- **Vague feedback** ("I don't like this screen"): screenshot the current screen first, then ask with options.
- **Parallel sessions** may touch the same files: before merging, pull `main`, resolve conflicts and rerun the checks without asking.
- **New chat** for each unrelated feature or when context is large: save a handoff prompt in `docs/` and give it in one line.
- **Finished work** ends with: the live or preview link, one phone-sized screenshot of what changed (if visual), 1-3 bullets on what changed from the user's view, 1-2 follow-up ideas, and the rough session cost if the tool can tell.
- Short answers, no em dashes, no ASCII diagrams. Never spoil films, TV or sport. Setup steps for the owner: numbered, a direct link for every step, only the ones an agent can't do.

## Design

Black, white and hairlines, in the spirit of vercel.com: dark only, Geist, white main button, small radii, no colour outside photos, few controls on screen at once. Colours live in `app/globals.css` and `tailwind.config.ts`, not inline. Home sections share `.frame` (ruled sides) and `.cells` (hairline grid). Use the `split:` breakpoint for photo left, panel right on the product page. The logo is the Lucide robot (`components/Logo.tsx`): Bilal wants to keep it.

The flow is home, then product: `components/DesignForm.tsx` makes the image and opens the product page. `/create` and `/image/:id` only redirect.

- **Gift ideas** (`lib/examples.ts`): real designs already uploaded to Printify. "From" prices on the home page (`lib/pricing/getFromPrice.ts`) are read from products made with the first one, and are left out until someone has opened that product once in the same environment. After changing that design, open it on every product, in GB and US, on the live site.
- **"What we print on"** (`productRange` in `lib/examples.ts`): a different design, style and colour for each product. Tapping one opens exactly what is pictured, so the photo must match its options, and `us` holds another colour where the US printer lacks it. An unavailable colour silently opens as black, so look at the full-flow screenshots after a change. Check new designs for logos: the image model put a real car badge on a camper van. Printify's hosts are blocked from cloud sessions, so make designs in a temporary Actions job and drop its commits before merging.
- **Claims:** the shop promises a free reprint or refund for faults within 30 days, and no change-of-mind returns (agreed with Bilal). Don't promise delivery times: Printify allows its printers up to 10 days before posting. Sizes and fabrics in `lib/printify/sizing.ts` come from the maker's specifications.
- **Photos:** multiplied onto a grey `.studio` background so their white disappears. `lib/images/hasWhiteBackground.ts` reads each photo first, and any photo without white edges shows normally. Nothing between `.studio` and the photo may create a stacking context.
- **Moved designs:** Printify keeps a photo's URL when the design moves, so `lib/images/photoUrlForPlacement.ts` adds the placement to it.
- **Frames:** Gemini sometimes puts a white frame around a scene although the prompt says not to. `lib/images/removeFrame.ts` cuts it off.

## Analytics

- **Visitor counts:** Vercel Web Analytics via `SiteAnalytics` in the root layout. `lib/analyticsUrl.ts` strips queries and ids from every URL first: extend it when a new route has an id or secret in its path.
