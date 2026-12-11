// The one Clothsy client. Server-only: the API key never reaches the browser.
import { Clothsy, type ClothsyOptions, type FetchLike } from "clothsy-ai";
import sharp from "sharp";
import { readAsset } from "@/lib/storage";

/** Zero-credit mode: on when CLOTHSY_SIMULATE=1 or no key is set. */
export const SIMULATED = process.env.CLOTHSY_SIMULATE === "1" || !process.env.CLOTHSY_API_KEY;

/**
 * Options for `new Clothsy()` and `createTryOnRoute()`. In simulated mode only the HTTP layer is faked,
 * so every call still runs through the real SDK (validation, idempotency keys, retries, typed errors).
 */
export const clothsyOptions: ClothsyOptions = SIMULATED ? { apiKey: "simulated", fetch: simulatedFetch } : {};

let client: Clothsy | undefined;
/** Lazy so `next build` works without CLOTHSY_API_KEY. */
export const clothsy = () => (client ??= new Clothsy(clothsyOptions));

/** The one credit gate: may this request start paid renders? Simulated mode costs nothing; live mode needs DEMO_PASSCODE. */
export const canSpend = (passcode: string | null | undefined) =>
  SIMULATED || (!!process.env.DEMO_PASSCODE && passcode === process.env.DEMO_PASSCODE);

// ---------------------------------------------------------------------------
// Simulator: answers the four endpoints the SDK calls with a labelled sharp composite.
// shortcut: simulator state is in-process memory, local dev only.

const sim = ((globalThis as { __clothsySim?: { images: Map<string, Blob>; results: Map<string, string> } }).__clothsySim ??= {
  images: new Map(),
  results: new Map(),
});

async function simulatedFetch(...[input, init]: Parameters<FetchLike>): Promise<Response> {
  const route = new URL(String(input)).pathname.replace(/^\/api\/v1/, "");

  if (route === "/account") return Response.json({ credits: 999 });

  if (route === "/images") {
    const id = `img_sim_${crypto.randomUUID()}`;
    sim.images.set(id, (init?.body as FormData).get("file") as Blob);
    return Response.json({ id, expiresAt: new Date(Date.now() + 86_400_000).toISOString() });
  }

  if (route === "/tryons" || route === "/tryons/sync") {
    const body = JSON.parse(String(init?.body));
    const id = `tryon_sim_${crypto.randomUUID()}`;
    const jpeg = await composite(await source(body.personImageId, body.personImageUrl), await source(body.garmentImageId, body.garmentImageUrl));
    sim.results.set(id, `data:image/jpeg;base64,${jpeg.toString("base64")}`);
    await new Promise((r) => setTimeout(r, 1500)); // lets the progress UI be seen in dev
    return Response.json({ id, status: "success", resultUrl: sim.results.get(id) });
  }

  const resultUrl = sim.results.get(route.replace("/tryons/", ""));
  if (resultUrl) return Response.json({ id: route.replace("/tryons/", ""), status: "success", resultUrl });
  return Response.json({ error: "Not found.", code: "NOT_FOUND" }, { status: 404 });
}

async function source(imageId?: string, url?: string): Promise<Buffer> {
  const blob = imageId && sim.images.get(imageId);
  if (blob) return Buffer.from(await blob.arrayBuffer());
  if (url) return readAsset(new URL(url).pathname); // garment URLs point at public/; the host is ignored here
  throw new Error(`Simulator has no image ${imageId}; it was uploaded before a restart.`);
}

// shortcut: a flat overlay, not a try-on. It only stands in so the pipeline runs without credits.
async function composite(person: Buffer, garment: Buffer): Promise<Buffer> {
  const W = 768, H = 1024;
  const piece = await sharp(garment).trim().unflatten().resize({ width: Math.round(W * 0.5), height: Math.round(H * 0.5), fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const label = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="56"><rect width="100%" height="100%" fill="#14183A"/><text x="24" y="37" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="#fff">Simulated preview, not a Clothsy render</text></svg>`,
  );
  return sharp(person)
    .rotate()
    .resize(W, H, { fit: "cover" })
    .composite([
      { input: piece.data, left: Math.round((W - piece.info.width) / 2), top: Math.round(H * 0.24) },
      { input: label, gravity: "south" },
    ])
    .jpeg({ quality: 84 })
    .toBuffer();
}
