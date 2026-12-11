import Link from "next/link";
import { notFound } from "next/navigation";
import { SIMULATED } from "@/lib/clothsy";
import { garment } from "@/lib/data";
import { TryOn } from "./TryOn";

export default async function Product({ params }: PageProps<"/store/p/[sku]">) {
  const g = garment((await params).sku);
  if (!g) notFound();

  return (
    <main className="pt-6">
      <Link href="/store" className="text-sm text-thread underline-offset-4 hover:underline">
        Back to the drop
      </Link>
      <div className="mt-6 grid gap-10 md:grid-cols-2 md:gap-14">
        <figure className="relative self-start bg-white md:sticky md:top-8">
          <img src={g.image} alt={g.title} className="aspect-[3/4] w-full object-contain" />
          {g.isNew && <span className="hangtag absolute top-5 left-0 bg-ink text-white">New</span>}
        </figure>

        <div>
          <h1 className="font-display text-4xl md:text-5xl">{g.title}</h1>
          <p className="mt-4 text-2xl tabular-nums">${g.price}</p>
          <dl className="mt-8 grid grid-cols-[6rem_1fr] gap-y-3 border-t border-seam pt-6">
            <dt className="text-thread">Colour</dt>
            <dd>{g.colours.join(", ")}</dd>
            <dt className="text-thread">Fit</dt>
            <dd>{g.fit}</dd>
            <dt className="text-thread">Style</dt>
            <dd>{g.styles.join(", ")}</dd>
          </dl>
          <div className="mt-10">
            <TryOn sku={g.sku} simulated={SIMULATED} />
          </div>
        </div>
      </div>
    </main>
  );
}
