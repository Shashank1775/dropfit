import type { Metadata } from "next";
import { connection } from "next/server";
import { clothsy, SIMULATED } from "@/lib/clothsy";
import { getLatestDrop } from "@/lib/drops";
import Console from "./Console";

export const metadata: Metadata = { title: "Brand console | DropFit" };

export default async function ConsolePage() {
  await connection();
  const [drop, credits] = await Promise.all([getLatestDrop(), clothsy().account.credits().catch(() => null)]);
  return <Console initialDrop={drop} credits={credits} simulated={SIMULATED} />;
}
