// Seed data. Client-safe (no fs), so the console can run the planner in the browser.
import catalogJson from "@/data/catalog.json";
import shoppersJson from "@/data/shoppers.json";
import type { Garment, Shopper } from "@/lib/types";

export const BRAND = "Kestrel Row"; // fictional demo label

export const catalog = catalogJson as Garment[];
export const shoppers = shoppersJson as Shopper[];
export const newArrivals = catalog.filter((g) => g.isNew);

/** Plan bounds for the console sliders and the drop API check. The budget tops out at every new piece on every shopper. */
export const LIMITS = { budget: newArrivals.length * shoppers.length, perShopper: 4 };

export const garment = (sku: string) => catalog.find((g) => g.sku === sku);
export const shopper = (id: string) => shoppers.find((s) => s.id === id);
