// Guest try-on through the official Clothsy route helper, behind the credit gate and a daily cap.
import { createTryOnRoute } from "clothsy-ai/next";
import { canSpend, clothsyOptions, SIMULATED } from "@/lib/clothsy";
import { garment } from "@/lib/data";
import { loadJson, saveJson } from "@/lib/storage";

export const maxDuration = 60;

const route = createTryOnRoute({
  ...clothsyOptions,
  resolveProduct: (sku, request) => {
    const g = garment(sku);
    if (!g) return null;
    // Clothsy needs a public https garment URL, which holds on Vercel; the simulator ignores the host.
    const url = new URL(g.image, request.url);
    url.protocol = "https:";
    return { imageUrl: url.href, title: g.title };
  },
});

export const GET = route.GET;

export async function POST(request: Request) {
  if (!canSpend(new URL(request.url).searchParams.get("code"))) {
    return Response.json({ message: "Enter the demo passcode to try this on." }, { status: 401 });
  }
  if (!SIMULATED) {
    // shortcut: read-modify-write can overshoot the cap by a few under concurrency; move to an atomic counter if it matters.
    const key = `guest/${new Date().toISOString().slice(0, 10)}.json`;
    const { count } = (await loadJson<{ count: number }>(key)) ?? { count: 0 };
    if (count >= Number(process.env.GUEST_DAILY_CAP ?? 15)) {
      return Response.json({ message: "Today's guest try-ons are used up. Come back tomorrow." }, { status: 429 });
    }
    await saveJson(key, { count: count + 1 });
  }
  return route.POST(request);
}
