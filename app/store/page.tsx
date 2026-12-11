import Link from "next/link";
import { catalog, newArrivals } from "@/lib/data";
import type { Garment } from "@/lib/types";

const [feature, ...rail] = newArrivals;
const core = catalog.filter((g) => !g.isNew);

function Piece({ g, big = false }: { g: Garment; big?: boolean }) {
  return (
    <Link href={`/store/p/${g.sku}`} className="group block">
      <div className="relative bg-white">
        <img src={g.image} alt={g.title} className="aspect-[3/4] w-full object-contain" />
        <span className="hangtag absolute top-4 left-0 bg-ink text-white">New</span>
      </div>
      {big ? (
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <span className="font-display text-2xl md:text-3xl">{g.title}</span>
          <span className="text-xl tabular-nums">${g.price}</span>
        </div>
      ) : (
        <div className="mt-3 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
          <span className="block font-medium group-hover:underline">{g.title}</span>
          <span className="text-thread tabular-nums sm:text-ink">${g.price}</span>
        </div>
      )}
    </Link>
  );
}

export default function Store() {
  return (
    <main>
      <section className="py-12 md:py-20">
        <h1 className="font-display text-6xl md:text-9xl">The winter drop</h1>
        <p className="mt-6 max-w-xl text-lg text-thread">
          {newArrivals.length} new pieces, in store now. Open any of them and try it on with your own photo before you buy.
        </p>
      </section>

      <section aria-label="New arrivals" className="grid gap-x-8 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Piece g={feature} big />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10">
          {rail.map((g) => (
            <Piece key={g.sku} g={g} />
          ))}
        </div>
      </section>

      <section className="mt-24">
        <h2 className="font-display text-3xl md:text-4xl">Year-round pieces</h2>
        <ul className="mt-6 divide-y divide-seam border-y border-seam">
          {core.map((g) => (
            <li key={g.sku}>
              <Link href={`/store/p/${g.sku}`} className="grid grid-cols-[4rem_1fr_auto] items-center gap-5 py-3 hover:bg-white">
                <img src={g.image} alt="" className="aspect-[3/4] w-16 bg-white object-contain" />
                <span>
                  <span className="block font-medium">{g.title}</span>
                  <span className="text-sm text-thread">
                    {g.colours.join(" and ")}, {g.fit} fit
                  </span>
                </span>
                <span className="pr-2 tabular-nums">${g.price}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
