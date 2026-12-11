# DropFit

**New arrivals, already on every shopper.** When a fashion brand launches a drop, DropFit uses the Clothsy AI try-on API to render each opted-in shopper in the new pieces that suit them best. It checks every render and gives each shopper a lookbook link that opens instantly. Store visitors can also try any piece on with their own photo.

Built for HackTheFashion Global'26. The demo brand, Kestrel Row, is fictional, and the images are clearly labelled placeholders.

Try-on is usually *pull*: the shopper has to find the button, upload a photo and wait, one item at a time. DropFit makes it *push*. The brand spends a fixed credit budget once, on the shopper and garment pairs most likely to land, and each shopper's first sight of the drop is a picture of themselves wearing it.

## How it uses Clothsy

Everything goes through the official `clothsy-ai` SDK: the core client, `clothsy-ai/next` and `clothsy-ai/react`.

| Clothsy feature | Where | What DropFit does with it |
|---|---|---|
| `new Clothsy()` | `lib/clothsy.ts` | One client, server-only, so the key never reaches the browser |
| `images.upload` | `lib/render.ts` | Each seed photo is uploaded once per drop and then referenced by `imageId`. This keeps DropFit inside the 30 uploads/min limit |
| `tryons.run` (sync endpoint, falls back to polling) | `lib/render.ts` | Three workers render the planned looks in parallel |
| `idempotencyKey` | `lib/render.ts` | The key is a sha256 of the person bytes, garment bytes and mode. The SDK's own retries never charge twice. The same hash names the stored render, so re-launching a drop costs 0 credits and finishes instantly |
| Typed errors + `friendlyMessage` | `lib/render.ts`, console | `TryOnFailedError` and `TryOnTimeoutError` get one retry with a fresh key. `InsufficientCreditsError` fails the rest of the queue cleanly. The console shows `friendlyMessage()` text |
| `account.credits()` | `/console` | Shows live credits next to the planned spend |
| `createTryOnRoute` (`clothsy-ai/next`) | `app/api/tryon/route.ts` | Guest try-on. `resolveProduct` maps a SKU to its garment image on the server, so the browser only ever sends a SKU. DropFit adds a passcode and a daily cap so credits can't be drained. The SDK's same-origin check stays on |
| `useTryOn` (`clothsy-ai/react`) | `app/store/p/[sku]/TryOn.tsx` | A custom UI on the headless hook. It uses the SDK's consent wording (18+, my photo), and `start()` only runs after consent |
| AI content label | everywhere a render appears | Each render has a visible "AI-generated try-on" tag and AI-generated alt text. Results are stored byte-for-byte, never re-encoded, so the XMP label Clothsy embeds survives |
| Simulated mode | `lib/clothsy.ts` | Only the SDK's `fetch` is swapped, for a labelled local composite. Validation, idempotency, retries, typed errors and the route helper all run the real SDK code for 0 credits |

## Architecture

Next.js 16 (App Router, TypeScript), Tailwind v4, `clothsy-ai`, `sharp`, `@vercel/blob`. There is no database: each drop is one JSON manifest in storage.

```
data/catalog.json, data/shoppers.json (seed; images under public/)
        │
/console ── planDrop() runs in the browser on every slider move (lib/planner, pure TS)
        │   "Launch drop" → POST /api/drops {budget, perShopper, passcode}
        ▼
/api/drops ── planDrop() again on the server (the client's plan is never trusted)
        │     saveDrop(manifest, every look "queued") + setLatestDrop
        │     after(() => renderDrop(drop))                       maxDuration 300
        ▼
lib/render ── 3 workers ─┬─ cache hit? renders/<sha256>.jpg ── done, 0 credits
                         └─ images.upload (once per photo per run)
                            tryons.run (idempotencyKey = content hash)
                            fetch result ─> lib/qc (sharp: size + garment colour present)
                            saveFile(renders/<sha256>.jpg) ─> saveDrop (progress)
        ▲
/console polls GET /api/drops/[id] every 1.5 s; the matrix fills with renders
/l/[token] ── getLookbook(token) ─> stored renders only, no Clothsy call, instant
/store/p/[sku] ── useTryOn ─> /api/tryon = createTryOnRoute + canSpend(passcode) + daily cap
```

**Planner** (`lib/planner.ts`): each shopper and new piece is scored +2 per shared style, +1.5 for a liked colour and +1 for a matching fit. Pieces in a colour the shopper avoids are never planned. Looks are dealt in rounds, so everyone gets one before anyone gets two, with a penalty for a category the shopper already has. Planning stops at the credit budget and the per-shopper cap. `npm test` checks those rules on the seed data.

**Quality check** (`lib/qc.ts`): a render fails if it is under 256 px, or if the garment's dominant colour covers less than 3% of it. Only passing renders enter the cache. Rejected renders are kept separately, and the console shows the reason.

**One credit gate** (`canSpend`): it covers both drop launches and guest try-ons. In simulated mode it always passes. In live mode it needs `DEMO_PASSCODE`.

**Storage** (`lib/storage.ts`): Vercel Blob when a store is connected, otherwise `.data/`, served by `/api/files/[...key]`.

| Path | What |
|---|---|
| `lib/types.ts`, `lib/data.ts` | Shapes; seed data and lookups (client-safe) |
| `lib/clothsy.ts` | `SIMULATED`, `clothsyOptions`, `clothsy()`, `canSpend()`, the simulator |
| `lib/storage.ts`, `lib/drops.ts` | Blob or disk files; drop manifests and lookbook tokens |
| `lib/planner.ts` (+ `.test.ts`), `lib/render.ts`, `lib/qc.ts` | Plan, render, quality check |
| `app/api/drops/**`, `app/api/tryon`, `app/api/files` | Drop API, guest try-on, local file serving |
| `app/page.tsx`, `app/console/**` | Landing page; brand console |
| `app/l/[token]/**`, `app/store/**` | Lookbook with email preview; storefront and product try-on |
| `components/AiBadge.tsx`, `app/globals.css` | The AI label and the design tokens (`hangtag`, `rail`, `stitch`) |

## Run it

```sh
npm install
npm run dev     # http://localhost:3000. Simulated mode: no keys needed, 0 credits
npm test        # planner rules
npm run build
```

With no `.env.local`, everything runs in simulated mode and every image is stamped "Simulated preview, not a Clothsy render". For live renders and the deploy, see [SETUP.md](SETUP.md).

| Env var | Effect |
|---|---|
| `CLOTHSY_API_KEY` | Live renders. Without it, the app runs simulated |
| `CLOTHSY_SIMULATE=1` | Forces simulated mode even with a key |
| `BLOB_STORE_ID` / `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage (public store; either credential works). Without both, files go to `.data/` |
| `DEMO_PASSCODE` | Live mode: required to launch a drop or run a guest try-on |
| `GUEST_DAILY_CAP` | Live mode: guest try-ons per UTC day (default 15) |

## Demo path (about 2 minutes)

1. **`/`**: click "Open the brand console".
2. **`/console`**: drag *Credit budget* and *Looks per shopper*, and the who-gets-what matrix re-plans instantly. Hover or focus a pick to see its score and what the shopper likes about it. Hatched cells are colours the shopper avoids.
3. Click **Launch drop**. Each cell gets a running cobalt stitch while Clothsy renders it, then fills with the render and its latency. Watch *looks done*, *credits spent* and *p50 render time*. Launch again and every look is a cache hit, for 0 credits.
4. Click **Open lookbook** on a shopper row. The page opens on the email preview card. Click *See your looks* and drag the before/after slider on each look. *Shop this piece* goes to the store.
5. **`/store/p/KR-105`**: upload a photo, tick consent and click *Try it on*. The result arrives with its AI label and time taken. This uses the official route helper and hook.

## Known limits

- A live guest try-on needs a public HTTPS garment URL, so it works on the Vercel deploy. Locally, it only works simulated. Drop rendering uploads bytes, so it works live anywhere.
- `after()` shares the function's 300 s limit, which fits a drop of about 15 looks at concurrency 3. If an invocation dies, re-launching resumes for free from the render cache.
- The colour check is coarse. It catches blank or wrong-colour renders, not fit, and light garments on light backgrounds pass easily.
- Renders are stored as `.jpg` / `image/jpeg` whatever their real format (browsers sniff the type). The guest daily cap can overshoot by a few under concurrent requests. The simulator keeps its state in memory, so restarting the dev server mid try-on loses it.
