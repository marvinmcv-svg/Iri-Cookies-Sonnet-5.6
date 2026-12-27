# Iri Cookies

Website for [@iri_cookies](https://www.instagram.com/iri_cookies/), homemade filled cookies in Santa Cruz, Bolivia.
Spanish by default with an English toggle.

- Flavor wheel hero: full-screen flavor colors, swipe or arrows, add straight to the box, with Three.js crumb bursts, GSAP entrance and scroll motion, and Lenis smooth scroll
- Menu by category, a box builder (6 or 12), extras, the December box and event cart enquiries
- Orders are composed on the page and sent to the shop over WhatsApp
- "Miga", an AI receptionist that answers menu questions and drafts the WhatsApp order

## Run it

```bash
npm install
```

```bash
npm run dev
```

Other commands: `npm test`, `npm run build`, `npm run preview`.
`preview` and static hosting serve no `/api/chat`, so Miga answers in offline mode there.

## The AI receptionist

Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY` to turn on AI replies.
Without a key, Miga answers common questions from built-in rules and hands everything else to WhatsApp.

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Server only. Never prefix it with `VITE_`. |
| `ANTHROPIC_MODEL` | Optional. Defaults to `claude-opus-5-6`; a smaller model such as `claude-haiku-5-5` costs far less per chat. |

Miga cannot confirm orders or take payment; she is told to defer allergens, fees and payment to the team.
Order drafts from the model are validated against the menu before they are shown.
The built-in rate limit (25 messages per 10 minutes per IP) is per server instance, so set a spend limit
on the API key and add a platform rate limit before real traffic.

## Deploy

Cloudflare Workers (`wrangler.jsonc`): the site is served as static assets and `worker/index.ts` answers `/api/chat`.

```bash
npm run deploy
```

To turn on AI replies on the live site, run this and paste the key when asked:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

`api/chat.ts` is the equivalent entry if you deploy to Vercel instead.

## Change the shop

| What | Where |
|---|---|
| Flavors, prices, boxes, extras, WhatsApp number, lead time | `src/data/menu.ts` |
| Hide the December box | `SHOP.showChristmas` in `src/data/menu.ts` |
| Page copy (ES / EN) | `src/i18n.ts` |
| Offline receptionist answers | `src/lib/brain.ts` |
| AI receptionist instructions | `server/receptionist.ts` |
| Colors and layout | `src/styles.css` |

## Brand and assets

Photos, videos, menu and prices come from the shop's Instagram. The logo and wordmark were traced from the menu
artwork. Fonts (Italianno, Newsreader, Instrument Sans) are close matches, not confirmed brand files.

Worth replacing when possible: the flavor cutouts come from 800px menu slides, and Nutella Churro has no photo.
Fit cookies are treated as not available in boxes; confirm that with the shop.
