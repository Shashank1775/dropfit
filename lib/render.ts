// Render pipeline: every planned look through the render cache or Clothsy, quality-checked, progress saved to the manifest. Server-only.
import { createHash } from "node:crypto";
import { InsufficientCreditsError, TryOnFailedError, TryOnTimeoutError, friendlyMessage } from "clothsy-ai";
import { SIMULATED, clothsy } from "@/lib/clothsy";
import { garment, shopper } from "@/lib/data";
import { saveDrop } from "@/lib/drops";
import { checkRender } from "@/lib/qc";
import { fileUrl, readAsset, saveFile } from "@/lib/storage";
import type { Drop, Look } from "@/lib/types";

const WORKERS = 3;

export async function renderDrop(drop: Drop): Promise<void> {
  // One serial chain so progress writes never land out of order. Each write is the whole manifest, so the next one heals a failed one.
  let chain: Promise<unknown> = Promise.resolve();
  const persist = () => (chain = chain.then(() => saveDrop(drop)).catch((e) => console.error("Saving drop failed:", e)));

  const uploads = new Map<string, Promise<string>>(); // public path -> Clothsy image id; uploads are capped at 30/min
  const upload = (publicPath: string, bytes: Buffer) => {
    if (!uploads.has(publicPath)) uploads.set(publicPath, clothsy().images.upload(bytes).then((img) => img.id));
    return uploads.get(publicPath)!;
  };

  async function render(l: Look): Promise<Partial<Look>> {
    const personPath = shopper(l.shopperId)!.photo;
    const g = garment(l.sku)!;
    const [person, gBytes] = await Promise.all([readAsset(personPath), readAsset(g.image)]);
    // Content-addressed: same photos + mode = same render, so repeat drops cost 0 credits.
    const key = createHash("sha256").update(person).update(gBytes).update(SIMULATED ? "sim" : "live").digest("hex").slice(0, 40);
    const hit = await fileUrl(`renders/${key}.jpg`);
    if (hit) return { status: "done", url: hit, cached: true, ms: 0 };

    const [personId, garmentId] = await Promise.all([upload(personPath, person), upload(g.image, gBytes)]);
    // A new key per attempt: the old one is bound to the try-on that failed.
    const attempt = (n: number) =>
      clothsy().tryons.run({ person: { imageId: personId }, garment: { imageId: garmentId }, title: g.title, consent: true, idempotencyKey: `df_${key}_${n}` });
    const res = await attempt(0).catch((e) => {
      if (e instanceof TryOnFailedError || e instanceof TryOnTimeoutError) return attempt(1);
      throw e;
    });
    const bytes = Buffer.from(await (await fetch(res.resultUrl)).arrayBuffer()); // also reads the simulator's data: URLs
    const rejected = await checkRender(bytes, gBytes);
    // Only QC-passed renders enter the cache; rejected ones are kept aside so the console can show why.
    const url = await saveFile(rejected ? `renders/rejected/${key}.jpg` : `renders/${key}.jpg`, bytes, "image/jpeg");
    return { status: rejected ? "rejected" : "done", url, error: rejected };
  }

  let next = 0;
  let outOfCredits = false;
  const worker = async () => {
    while (!outOfCredits && next < drop.looks.length) {
      const l = drop.looks[next++];
      l.status = "rendering";
      persist();
      const started = Date.now();
      let result: Partial<Look>;
      try {
        result = await render(l);
      } catch (e) {
        result = { status: "failed", error: friendlyMessage(e) };
        if (e instanceof InsufficientCreditsError) {
          outOfCredits = true;
          for (const q of drop.looks) if (q.status === "queued") Object.assign(q, result);
        }
      }
      Object.assign(l, { ms: Date.now() - started }, result);
      persist();
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));

  drop.status = "done";
  await persist();
}
