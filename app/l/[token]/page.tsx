// A shopper's lookbook: stored renders only, no client fetching and no Clothsy calls, so it loads instantly.
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiBadge } from "@/components/AiBadge";
import { BRAND, garment, shopper } from "@/lib/data";
import { getLookbook } from "@/lib/drops";
import { list } from "@/lib/planner";
import { BeforeAfter } from "./BeforeAfter";

export default async function Lookbook({ params }: PageProps<"/l/[token]">) {
  const res = await getLookbook((await params).token);
  if (!res) notFound();
  const s = shopper(res.shopperId)!;
  const looks = res.drop.looks.filter((l) => l.shopperId === s.id && l.status === "done");

  return (
    <main className="pb-24">
      <section aria-label="Email preview" className="bg-blush px-4 pt-6 pb-10">
        <div className="mx-auto max-w-xl">
          <p className="font-display text-xl">{BRAND}</p>
          <p className="mt-6 text-sm text-ink/75">The email {s.name} gets when the drop goes live. This is a preview; nothing is sent.</p>
          <article className="mt-3 bg-white p-5 md:p-7">
            <dl className="grid grid-cols-[3rem_1fr] gap-y-1 border-b border-seam pb-4 text-sm">
              <dt className="text-thread">From</dt>
              <dd>{BRAND}</dd>
              <dt className="text-thread">To</dt>
              <dd className="truncate">{s.email}</dd>
            </dl>
            <h2 className="mt-4 text-xl font-bold">Your new drop, already on you</h2>
            <p className="mt-1 text-thread">
              {looks.length} new pieces, picked for your style and shown on your own photo.
            </p>
            {looks.length > 0 && (
              <div className="mt-5 bg-chalk pt-2 pr-2 pb-3">
                <div className="grid grid-cols-3 gap-2 pl-2">
                  {looks.slice(0, 3).map((l) => (
                    <img key={l.sku} src={l.url} alt={`${garment(l.sku)!.title} on ${s.name}, AI-generated`} className="aspect-[3/4] w-full bg-seam object-cover" />
                  ))}
                </div>
                <div className="mt-3">
                  <AiBadge simulated={res.drop.simulated} />
                </div>
              </div>
            )}
            <a href="#looks" className="mt-6 block bg-ink py-3.5 text-center font-semibold text-white hover:bg-cobalt">
              See your looks
            </a>
          </article>
        </div>
      </section>

      <div id="looks" className="mx-auto max-w-5xl scroll-mt-4">
        <h1 className="px-5 pt-14 pb-10 font-display text-4xl md:pt-20 md:text-7xl">{s.name}, here’s the new drop on you.</h1>

        <div className="space-y-16 md:space-y-24">
          {looks.map((l, i) => {
            const g = garment(l.sku)!;
            return (
              <article key={l.sku} className="md:grid md:grid-cols-[minmax(0,30rem)_1fr] md:items-end md:gap-12 md:px-5">
                <div className="relative">
                  <BeforeAfter before={s.photo} after={l.url!} alt={`${s.name} wearing the ${g.title}, AI-generated`} loading={i === 0 ? "eager" : "lazy"} />
                  <div className="pointer-events-none absolute top-4 left-0 flex flex-col items-start gap-2">
                    <span className="hangtag bg-ink text-white">
                      {g.title}
                      <span className="tabular-nums">${g.price}</span>
                      <span className="font-normal">Size {s.size}</span>
                    </span>
                    <AiBadge simulated={res.drop.simulated} />
                  </div>
                </div>
                <div className="px-5 pt-5 md:px-0 md:pb-4">
                  <p className="font-display text-2xl md:text-3xl">{g.title}</p>
                  <p className="mt-3 max-w-prose text-lg text-thread">Picked because you like {list.format(l.reasons)}.</p>
                  <Link href={`/store/p/${l.sku}`} className="mt-5 inline-block bg-cobalt px-6 py-3 font-semibold text-white hover:bg-ink">
                    Shop this piece
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {res.drop.status === "rendering" && <p className="px-5 pt-16 text-thread">More looks are on the way. Refresh in a minute to see them.</p>}
        {res.drop.status === "done" && looks.length === 0 && (
          <p className="px-5 text-thread">
            None of this drop’s looks are ready for you.{" "}
            <Link href="/store" className="text-ink underline underline-offset-4">
              Browse the drop in the store
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
