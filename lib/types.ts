type Fit = "slim" | "regular" | "relaxed";

/** One row of data/catalog.json. `image` is a path under public/. */
export interface Garment {
  sku: string; // [A-Za-z0-9-] only: it ends up in idempotency keys and URLs
  title: string;
  category: string; // tops | knitwear | outerwear | dresses
  colours: string[];
  fit: Fit;
  styles: string[];
  price: number;
  image: string;
  isNew: boolean; // part of the drop being launched
}

/** One row of data/shoppers.json: an opted-in shopper. `photo` is a path under public/. */
export interface Shopper {
  id: string; // [a-z0-9-] only
  name: string;
  email: string;
  photo: string;
  size: string;
  fit: Fit;
  styles: string[];
  colours: string[]; // liked
  avoid: string[]; // never render these colours on this shopper
}

export interface PlanOptions {
  budget: number; // total credits (1 credit = 1 look)
  perShopper: number; // max looks per shopper
}

/** Output of lib/planner planDrop(). */
export interface PlannedLook {
  shopperId: string;
  sku: string;
  score: number;
  reasons: string[]; // what the shopper likes about it, completing "you like ...": "minimal and classic styles", "cream", "a slim fit"
}

export type LookStatus = "queued" | "rendering" | "done" | "failed" | "rejected";

export interface Look extends PlannedLook {
  status: LookStatus;
  url?: string; // stored render (Blob URL or /api/files/...), never the 24 h Clothsy URL
  cached?: boolean; // served from the render cache, 0 credits
  ms?: number; // render latency
  error?: string; // failed: friendlyMessage() text; rejected: the quality check's reason
}

/** The drop manifest, stored as drops/<id>.json. The only persistent state. */
export interface Drop extends PlanOptions {
  id: string;
  createdAt: string;
  simulated: boolean;
  status: "rendering" | "done";
  links: Record<string, string>; // shopperId -> lookbook token
  looks: Look[];
}
