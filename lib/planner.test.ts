import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, garment, newArrivals, shoppers } from "@/lib/data";
import { avoided, planDrop } from "@/lib/planner";

test("planDrop keeps the budget, the per-shopper cap, avoided colours and fairness", () => {
  for (const budget of [1, 3, 5, 12, LIMITS.budget])
    for (const perShopper of [1, 2, LIMITS.perShopper]) {
      const plan = planDrop(newArrivals, shoppers, { budget, perShopper });
      assert.ok(plan.length <= budget, `budget ${budget}`);
      for (const s of shoppers) {
        const mine = plan.filter((l) => l.shopperId === s.id);
        assert.ok(mine.length <= perShopper, `${s.id} over cap`);
        if (budget >= shoppers.length) assert.ok(mine.length >= 1, `${s.id} got no look`);
        for (const l of mine) assert.ok(!avoided(s, garment(l.sku)!), `${s.id} got avoided ${l.sku}`);
      }
    }
});
