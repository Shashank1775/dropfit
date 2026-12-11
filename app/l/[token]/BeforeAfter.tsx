"use client";
import { useState, type KeyboardEvent, type PointerEvent } from "react";

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const KEYS: Record<string, (pos: number) => number> = {
  ArrowLeft: (p) => p - 5,
  ArrowDown: (p) => p - 5,
  ArrowRight: (p) => p + 5,
  ArrowUp: (p) => p + 5,
  Home: () => 0,
  End: () => 100,
};

/** The shopper's own photo (left) over the try-on (right). Drag sideways on the image, or focus the handle and use the arrow keys. */
export function BeforeAfter({ before, after, alt, loading }: { before: string; after: string; alt: string; loading: "eager" | "lazy" }) {
  const [pos, setPos] = useState(50);

  function drag(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    setPos(clamp(Math.round(((e.clientX - box.left) / box.width) * 100)));
  }

  function key(e: KeyboardEvent) {
    const next = KEYS[e.key];
    if (!next) return;
    e.preventDefault();
    setPos(clamp(next(pos)));
  }

  return (
    // touch-pan-y: vertical swipes still scroll the page on phones, sideways swipes move the split
    <div
      className="relative aspect-[3/4] touch-pan-y overflow-hidden bg-seam select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        if (e.pointerType === "mouse") drag(e);
      }}
      onPointerMove={drag}
    >
      <img src={after} alt={alt} loading={loading} className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="pointer-events-none absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt="Your original photo" loading={loading} className="size-full object-cover" />
        <span className="absolute bottom-4 left-4 bg-white px-2 py-1 text-xs font-semibold">Your photo</span>
      </div>
      <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${pos}%` }}>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Compare your photo with the try-on"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pos}
          aria-valuetext={`${pos}% your photo`}
          onKeyDown={key}
          className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full bg-white text-ink shadow-lg shadow-ink/25"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  );
}
