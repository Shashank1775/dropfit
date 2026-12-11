// Drop planner. Pure and browser-safe: the console re-runs it on every slider move.
import type { Garment, PlanOptions, PlannedLook, Shopper } from "@/lib/types";

type Candidate = PlannedLook & { category: string };

export const list = new Intl.ListFormat("en");

/** The garment colour this shopper avoids, if any. Such pairs are never planned. */
export const avoided = (s: Shopper, g: Garment) => g.colours.find((c) => s.avoid.includes(c));

/** Score one shopper x garment pair, or null if the garment has a colour the shopper avoids. */
function candidate(s: Shopper, g: Garment): Candidate | null {
  if (avoided(s, g)) return null;
  const styles = g.styles.filter((t) => s.styles.includes(t));
  const favourite = g.colours.find((c) => s.colours.includes(c));
  const fit = g.fit === s.fit;
  return {
    shopperId: s.id,
    sku: g.sku,
    category: g.category,
    score: styles.length * 2 + (favourite ? 1.5 : 0) + (fit ? 1 : 0),
    // Things the shopper likes, phrased to complete "you like ...": the lookbook and console both read them that way.
    reasons: [
      ...(styles.length ? [`${list.format(styles)} ${styles.length > 1 ? "styles" : "style"}`] : []),
      ...(favourite ? [favourite] : []),
      ...(fit ? [`a ${g.fit} fit`] : []),
    ],
  };
}

/** Best looks within the credit budget, dealt in rounds so every shopper gets one before anyone gets two. */
export function planDrop(garments: Garment[], shoppers: Shopper[], { budget, perShopper }: PlanOptions): PlannedLook[] {
  const pool = shoppers.map((s) => garments.flatMap((g) => candidate(s, g) ?? []));
  const worn = shoppers.map(() => new Set<string>()); // categories each shopper already has
  const adjusted = (i: number, c: Candidate) => c.score - (worn[i].has(c.category) ? 2 : 0); // nudge towards variety
  const top = (i: number) => pool[i].reduce<Candidate | undefined>((b, c) => (b && adjusted(i, b) >= adjusted(i, c) ? b : c), undefined);
  const looks: PlannedLook[] = [];

  for (let round = 0; round < perShopper; round++) {
    const turns = shoppers
      .flatMap((_, i) => {
        const c = top(i);
        return c && adjusted(i, c) > 0 ? [{ i, c, value: adjusted(i, c) }] : [];
      })
      .sort((a, b) => b.value - a.value); // stable sort: ties keep shopper order
    for (const { i, c } of turns) {
      if (looks.length >= budget) return looks;
      pool[i].splice(pool[i].indexOf(c), 1);
      const { category, ...look } = c;
      worn[i].add(category);
      looks.push(look);
    }
  }
  return looks;
}
