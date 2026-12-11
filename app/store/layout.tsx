import Link from "next/link";
import { BRAND } from "@/lib/data";

export default function StoreLayout({ children }: LayoutProps<"/store">) {
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-10">
      <header className="flex items-baseline justify-between gap-6 border-b border-seam py-5">
        <Link href="/store" className="font-display text-2xl">
          {BRAND}
        </Link>
        <p className="hidden text-sm text-thread sm:block">Try any piece on with your own photo</p>
      </header>
      {children}
      <footer className="mt-24 border-t border-seam py-8 text-sm text-thread">
        {BRAND} is a fictional label made for the DropFit demo. Virtual try-on by Clothsy AI.
      </footer>
    </div>
  );
}
