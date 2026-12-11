// Launch a drop: plan on the server (never trust the client's plan), save the manifest, render after responding.
import { after } from "next/server";
import { SIMULATED, canSpend } from "@/lib/clothsy";
import { LIMITS, newArrivals, shoppers } from "@/lib/data";
import { newDropId, newToken, saveDrop, setLatestDrop } from "@/lib/drops";
import { planDrop } from "@/lib/planner";
import { renderDrop } from "@/lib/render";
import type { Drop } from "@/lib/types";

export const maxDuration = 300;

const upTo = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max;

export async function POST(req: Request) {
  const { budget, perShopper, passcode } = (await req.json().catch(() => null)) ?? {};
  if (!upTo(budget, LIMITS.budget) || !upTo(perShopper, LIMITS.perShopper))
    return Response.json({ message: `Budget must be a whole number from 1 to ${LIMITS.budget}, and looks per shopper from 1 to ${LIMITS.perShopper}.` }, { status: 400 });
  if (!canSpend(passcode)) return Response.json({ message: "Enter the demo passcode to launch a live drop." }, { status: 401 });

  const planned = planDrop(newArrivals, shoppers, { budget, perShopper });
  if (!planned.length) return Response.json({ message: "No shopper matches any new piece, so there is nothing to render." }, { status: 400 });

  const id = newDropId();
  const drop: Drop = {
    id,
    createdAt: new Date().toISOString(),
    simulated: SIMULATED,
    budget,
    perShopper,
    status: "rendering",
    links: Object.fromEntries([...new Set(planned.map((l) => l.shopperId))].map((s) => [s, newToken(id)])),
    looks: planned.map((l) => ({ ...l, status: "queued" })),
  };
  await saveDrop(drop);
  await setLatestDrop(id);
  after(() => renderDrop(drop));
  return Response.json(drop, { status: 202 }); // serialised now, before renderDrop starts changing it
}
