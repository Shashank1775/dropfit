"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useTryOn, type TryOnState } from "clothsy-ai/react";
import { AiBadge } from "@/components/AiBadge";

const STEPS: Partial<Record<TryOnState, string>> = {
  preparing: "Preparing your photo",
  uploading: "Uploading your photo",
  processing: "Creating your try-on",
};

// The result lands below the fold on a laptop screen. Module-level so the ref fires once, when the result mounts.
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: "smooth", block: "center" });

export function TryOn({ sku, simulated }: { sku: string; simulated: boolean }) {
  const [code, setCode] = useState("");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [consent, setConsent] = useState(false);
  const [clock, setClock] = useState({ start: 0, now: 0 });
  const { state, start, reset, resultUrl, error } = useTryOn({ endpoint: `/api/tryon?code=${encodeURIComponent(code)}` });
  const step = STEPS[state];
  const seconds = (clock.now - clock.start) / 1000;

  useEffect(() => {
    if (!step) return;
    const tick = setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 200);
    return () => {
      clearInterval(tick);
      setClock((c) => ({ ...c, now: Date.now() })); // freeze at the moment the run ended
    };
  }, [step]);

  function choose(file?: File) {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(file ? { file, url: URL.createObjectURL(file) } : null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!photo) return;
    setClock({ start: Date.now(), now: Date.now() });
    void start(photo.file, sku);
  }

  return (
    <section aria-labelledby="tryon-title" className="bg-white p-5 md:p-7">
      <h2 id="tryon-title" className="font-display text-2xl">
        See it on you
      </h2>
      <p className="mt-2 text-thread">Upload a full-length photo of yourself and Clothsy AI puts this piece on you.</p>
      {simulated && <p className="mt-2 text-sm text-thread">Simulated mode: you get a labelled preview and no credits are spent.</p>}

      {state === "success" && resultUrl ? (
        <div className="mt-6">
          <figure ref={reveal} className="relative mx-auto max-w-sm bg-chalk">
            <img src={resultUrl} alt="You wearing this piece, AI-generated" className="aspect-[3/4] w-full object-cover" />
            <div className="absolute top-4 left-0">
              <AiBadge simulated={simulated} />
            </div>
          </figure>
          <p role="status" className="mt-4 text-center">
            Ready in <span className="font-semibold tabular-nums">{seconds.toFixed(1)} s</span>
          </p>
          <button
            type="button"
            onClick={() => {
              reset();
              choose();
              setConsent(false);
            }}
            className="mt-4 w-full border border-ink py-3 font-semibold hover:bg-chalk"
          >
            Try another photo
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6">
          <fieldset disabled={!!step} className="grid grid-cols-[5rem_1fr] gap-x-4 gap-y-5 sm:grid-cols-[6.5rem_1fr] sm:gap-x-5">
            <div className="relative row-span-3 aspect-[3/4] self-start overflow-hidden bg-chalk">
              {photo ? (
                <img src={photo.url} alt="Your chosen photo" className="size-full object-cover" />
              ) : (
                <span className="grid size-full place-items-center px-2 text-center text-xs text-thread">No photo yet</span>
              )}
              {step && <div className="absolute inset-0 animate-pulse bg-cobalt/30" />}
            </div>

            <div>
              <label htmlFor="tryon-photo" className="block font-semibold">
                Your photo
              </label>
              <input
                id="tryon-photo"
                type="file"
                accept="image/jpeg,image/png"
                aria-describedby="tryon-photo-hint"
                onChange={(e) => choose(e.target.files?.[0])}
                className="mt-2 block w-full text-xs file:mr-3 file:cursor-pointer file:border-0 file:bg-ink file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
              <p id="tryon-photo-hint" className="mt-1 text-xs text-thread">
                JPEG or PNG. Stand facing the camera in good light.
              </p>
            </div>

            {!simulated && (
              <div>
                <label htmlFor="tryon-code" className="block font-semibold">
                  Demo passcode
                </label>
                <input
                  id="tryon-code"
                  type="password"
                  autoComplete="off"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-2 w-full border border-seam px-3 py-2"
                />
              </div>
            )}

            <label className="col-span-2 flex gap-3 text-sm sm:col-span-1">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-ink"
              />
              <span>I&apos;m 18 or over, this is a photo of me, and I agree to it being processed by Clothsy AI to create this try-on. The result is AI-generated.</span>
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={!!step || !consent || !photo || (!simulated && !code)}
            className="mt-6 w-full bg-cobalt py-3.5 font-semibold text-white disabled:cursor-not-allowed disabled:bg-seam disabled:text-thread"
          >
            Try it on
          </button>

          <p role="status" className="mt-4 min-h-6 text-center">
            {step && (
              <>
                {step}… <span className="tabular-nums">{Math.floor(seconds)} s</span>
              </>
            )}
          </p>
          {state === "error" && (
            <p role="alert" className="mt-2 border-l-4 border-alert pl-3 text-alert">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
