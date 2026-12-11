"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import { AiBadge } from "@/components/AiBadge";
import { BRAND, LIMITS, catalog, newArrivals, shoppers } from "@/lib/data";
import { avoided, planDrop } from "@/lib/planner";
import type { Drop, Garment, Look, LookStatus, PlannedLook, Shopper } from "@/lib/types";

/** fetch JSON; throws the API's {message} on 4xx/5xx. */
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message ?? `Request failed with status ${res.status}.`);
  return body;
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export default function Console({ initialDrop, credits, simulated }: { initialDrop: Drop | null; credits: number | null; simulated: boolean }) {
  const router = useRouter();
  const [budget, setBudget] = useState(initialDrop?.budget ?? 15);
  const [perShopper, setPerShopper] = useState(initialDrop?.perShopper ?? 3);
  const [passcode, setPasscode] = useState("");
  const [drop, setDrop] = useState(initialDrop);
  const [error, setError] = useState<string | null>(null);
  const [launching, startLaunch] = useTransition();
  const plan = useMemo(() => planDrop(newArrivals, shoppers, { budget, perShopper }), [budget, perShopper]);

  // Poll while the drop renders; this also resumes a drop that was still rendering when the page loaded.
  const pollId = drop?.status === "rendering" ? drop.id : null;
  useEffect(() => {
    if (!pollId) return;
    const ctrl = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const tick = () =>
      api<Drop>(`/api/drops/${pollId}`, { signal: ctrl.signal }).then(
        (d) => {
          setDrop(d);
          if (d.status === "done") router.refresh(); // re-reads the account credits
          else timer = setTimeout(tick, 1500);
        },
        (e: Error) => {
          if (!ctrl.signal.aborted) setError(`${e.message} Reload the page to resume.`);
        },
      );
    timer = setTimeout(tick, 1500);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [pollId, router]);

  const launch = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startLaunch(async () => {
      try {
        const init = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ budget, perShopper, passcode }) };
        setDrop(await api<Drop>("/api/drops", init));
      } catch (err) {
        setError((err as Error).message);
      }
    });
  };

  const looks = drop?.looks ?? [];
  const done = looks.filter((l) => l.status === "done");
  const cached = done.filter((l) => l.cached).length;
  const spent = looks.filter((l) => !l.cached && (l.status === "done" || l.status === "rejected")); // a QC-rejected render still cost a credit
  const ms = spent.flatMap((l) => l.ms ?? []).sort((a, b) => a - b);
  const p50 = ms[Math.ceil(ms.length / 2) - 1]; // nearest-rank median of real (non-cached) renders

  return (
    <main className="mx-auto max-w-[96rem] px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="flex items-baseline gap-3">
          <Link href="/" className="font-display text-xl">
            DropFit
          </Link>
          <span className="text-sm text-thread">Brand console for {BRAND}</span>
        </p>
        <span className={`hangtag ${simulated ? "bg-blush" : "bg-cobalt text-white"}`}>{simulated ? "Simulated mode" : "Live Clothsy API"}</span>
      </header>

      <div className="mt-10 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_28rem] lg:grid-rows-[auto_1fr]">
        <div>
          <h1 className="font-display text-5xl sm:text-7xl">Plan the drop</h1>
          <p className="mt-5 max-w-[54ch] text-thread">
            {newArrivals.length} new arrivals, {shoppers.length} opted-in shoppers. Every planned look is one Clothsy try-on render, so the budget is your credit spend.
            Move a slider and the plan below updates.
          </p>
        </div>

        <form onSubmit={launch} className="grid gap-6 border-2 border-ink bg-white p-5 sm:p-6 lg:row-span-2">
          <Slider label="Credit budget" value={budget} max={LIMITS.budget} onChange={setBudget} />
          <Slider label="Looks per shopper" value={perShopper} max={LIMITS.perShopper} onChange={setPerShopper} />
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-seam pt-5">
            <Stat value={plan.length} label="planned credits" />
            {simulated ? (
              <p className="max-w-[11rem] text-sm text-thread">Simulated mode: no credits used</p>
            ) : (
              <Stat value={credits ?? "Unknown"} label="credits in account" />
            )}
          </div>
          {!simulated && (
            <label className="grid gap-1.5 text-sm text-thread">
              Demo passcode
              <input
                type="password"
                required
                autoComplete="off"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="border border-thread bg-chalk px-3 py-2 text-base text-ink"
              />
            </label>
          )}
          <button disabled={launching || !!pollId || !plan.length} className="bg-cobalt px-5 py-3.5 font-semibold text-white hover:bg-ink disabled:cursor-not-allowed disabled:bg-thread">
            {launching ? "Launching" : pollId ? `Rendering ${done.length} of ${looks.length}` : "Launch drop"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-alert">
              {error}
            </p>
          )}
        </form>

        <section aria-labelledby="catalog" className="min-w-0">
          <h2 id="catalog" className="mb-3 text-sm text-thread">
            The {BRAND} catalog. Pieces tagged New are in this drop.
          </h2>
          <ul className="rail">
            {catalog.map((g) => (
              <li key={g.sku} className="w-24">
                <img src={g.image} alt="" className="aspect-3/4 w-full bg-white object-cover" />
                {g.isNew && <span className="hangtag absolute top-7 -left-1 bg-cobalt text-white">New</span>}
                <p className="mt-1.5 text-xs leading-tight">{g.title}</p>
                <p className="text-xs text-thread">${g.price}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="plan" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h2 id="plan" className="font-display text-3xl">
              Who gets what
            </h2>
            <p className="mt-2 text-sm text-thread">Hover or focus a pick to see why the planner chose it.</p>
          </div>
          {drop && (
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <div aria-live="polite">
                <Stat value={`${done.length}/${looks.length}`} label="looks done" />
              </div>
              <Stat value={cached} label="cache hits" />
              <Stat value={spent.length} label="credits spent" />
              <Stat value={p50 == null ? "–" : seconds(p50)} label="p50 render time" />
              <AiBadge simulated={drop.simulated} />
            </div>
          )}
        </div>

        <div className="mt-5 overflow-x-auto pb-4">
          <table className="border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-chalk">
                  <span className="sr-only">Shopper</span>
                </th>
                {newArrivals.map((g) => (
                  <th key={g.sku} scope="col" className="w-28 align-top text-left text-xs font-semibold leading-tight">
                    <img src={g.image} alt="" className="mb-1.5 aspect-3/4 w-full bg-white object-cover" />
                    {g.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shoppers.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="sticky left-0 z-10 bg-chalk pr-2 text-left align-top font-normal">
                    <div className="flex w-28 flex-col gap-2 sm:w-52 sm:flex-row sm:gap-3">
                      <img src={s.photo} alt="" className="aspect-3/4 w-10 shrink-0 bg-seam object-cover sm:w-14" />
                      <div className="text-xs leading-snug text-thread">
                        <p className="text-base font-semibold text-ink">
                          {s.name} <span className="text-sm font-normal text-thread">size {s.size}</span>
                        </p>
                        <p>Likes {s.styles.join(", ")}</p>
                        <p>
                          Avoids <s className="decoration-alert decoration-2">{s.avoid.join(", ")}</s>
                        </p>
                        {drop?.links[s.id] && (
                          <Link href={`/l/${drop.links[s.id]}`} target="_blank" className="mt-2 inline-block font-semibold text-cobalt underline underline-offset-2">
                            Open lookbook
                          </Link>
                        )}
                      </div>
                    </div>
                  </th>
                  {newArrivals.map((g) => (
                    <td key={g.sku} className="p-0">
                      <Cell
                        s={s}
                        g={g}
                        pick={plan.find((p) => p.shopperId === s.id && p.sku === g.sku)}
                        look={looks.find((l) => l.shopperId === s.id && l.sku === g.sku)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 text-sm text-thread">
      {label}
      <span className="font-display text-3xl text-ink">{value}</span>
      <input type="range" min={1} max={max} value={value} onChange={(e) => onChange(e.target.valueAsNumber)} className="col-span-2 mt-2 accent-cobalt" />
    </label>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <p className="text-sm text-thread">
      <span className="block font-display text-3xl text-ink">{value}</span>
      {label}
    </p>
  );
}

const FRAME: Record<LookStatus | "planned", string> = {
  planned: "border border-ink bg-white",
  queued: "border-2 border-dashed border-cobalt/40 bg-white",
  rendering: "stitch",
  done: "bg-seam",
  rejected: "border-2 border-alert bg-white",
  failed: "border-2 border-alert bg-alert/5",
};

/** One shopper x garment square: the drop's look if there is one, else the current plan's pick, else blocked or empty. */
function Cell({ s, g, pick, look }: { s: Shopper; g: Garment; pick?: PlannedLook; look?: Look }) {
  const box = "relative block aspect-3/4 w-28 overflow-hidden text-xs";
  const it = look ?? pick;
  if (!it) {
    const colour = avoided(s, g);
    if (!colour) return <div className={`${box} border border-seam`} />;
    return (
      <div
        title={`${s.name} avoids ${colour}`}
        className={`${box} grid place-items-center bg-[image:repeating-linear-gradient(135deg,var(--color-seam)_0_1.5px,transparent_0_9px)] text-thread`}
      >
        <span>
          avoids <s className="decoration-alert decoration-2">{colour}</s>
        </span>
      </div>
    );
  }

  const status = look?.status ?? "planned";
  const caption = {
    planned: <span className="text-thread">Planned</span>,
    queued: <span className="text-thread">Queued</span>,
    rendering: <span className="font-semibold text-cobalt">Rendering</span>,
    done: (
      <>
        {look?.cached ? (
          <span className="bg-blush px-1 font-semibold">cached</span>
        ) : (
          look?.ms != null && <span className="bg-white/90 px-1 font-semibold">{seconds(look.ms)}</span>
        )}
      </>
    ),
    rejected: <span className="line-clamp-4 text-alert">Rejected: {look?.error}</span>,
    failed: <span className="line-clamp-4 text-alert">Failed: {look?.error}</span>,
  }[status];

  return (
    <div tabIndex={0} className={`group ${box} ${FRAME[status]}`}>
      {status === "done" && look?.url ? (
        <img src={look.url} alt={`${s.name} wearing the ${g.title}, AI-generated`} className="size-full object-cover transition-opacity duration-700 starting:opacity-0" />
      ) : (
        <span className="hangtag absolute top-2 -left-0.5 bg-ink text-white">{it.score}</span>
      )}
      <p className="absolute inset-x-1.5 bottom-1.5">{caption}</p>
      <div className="absolute inset-0 bg-ink/90 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100">
        <p className="font-semibold">Score {it.score}</p>
        <p className="mt-1">{s.name} likes</p>
        <ul className="mt-0.5 space-y-0.5">
          {it.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
