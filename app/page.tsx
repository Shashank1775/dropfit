import Link from "next/link";
import { connection } from "next/server";
import { AiBadge } from "@/components/AiBadge";
import { BRAND, shopper, shoppers } from "@/lib/data";
import { getLatestDrop } from "@/lib/drops";

export default async function Home() {
  await connection();
  const drop = await getLatestDrop();
  const [lookbook] = Object.entries(drop?.links ?? {}); // [shopperId, token] of the first shopper
  const rail = shoppers.map((s) => ({ s, url: drop?.looks.find((l) => l.shopperId === s.id && l.status === "done")?.url }));

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-10">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="font-display text-xl">DropFit</span>
        <span className="text-sm text-thread">Demo brand: {BRAND} (fictional)</span>
      </header>

      <section className="py-14 sm:py-20">
        <h1 className="max-w-[14ch] font-display text-[2.5rem] sm:text-7xl lg:text-8xl">New arrivals, already on every shopper.</h1>
        <p className="mt-6 max-w-[52ch] text-lg text-thread">
          When a brand launches a drop, Clothsy AI try-on renders each opted-in shopper in the new pieces before they open the email.
        </p>
        <nav className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href="/console" className="bg-cobalt px-6 py-3.5 font-semibold text-white hover:bg-ink">
            Open the brand console
          </Link>
          <Link href="/store" className="border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-white">
            Visit the storefront
          </Link>
          {lookbook && (
            <Link href={`/l/${lookbook[1]}`} className="font-semibold underline decoration-2 underline-offset-4 hover:text-cobalt">
              See {shopper(lookbook[0])?.name}&apos;s lookbook
            </Link>
          )}
        </nav>
      </section>

      <section aria-label="Opted-in shoppers" className="mt-auto">
        <ul className="rail">
          {rail.map(({ s, url }) => (
            <li key={s.id} className="w-32 sm:w-40">
              <img src={url ?? s.photo} alt={url ? `${s.name} wearing the new drop, AI-generated` : s.name} className="aspect-3/4 w-full bg-seam object-cover" />
              <span className="hangtag absolute top-8 -left-1 bg-blush">
                {s.name}, size {s.size}
              </span>
            </li>
          ))}
        </ul>
        {drop && rail.some((r) => r.url) && <AiBadge simulated={drop.simulated} />}
      </section>
    </main>
  );
}
