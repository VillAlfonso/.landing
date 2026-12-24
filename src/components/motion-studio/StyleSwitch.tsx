"use client";

import { useState } from "react";
import { comparisons } from "@/data/motionStudio";

export default function StyleSwitch() {
  const [set, setSet] = useState(0);
  const [shot, setShot] = useState(1);
  const [split, setSplit] = useState(50);
  const comparison = comparisons[set];
  const pair = comparison.pairs[shot];
  return (
    <div>
      <div role="group" aria-label="Which styles to compare" className="flex flex-wrap gap-2">
        {comparisons.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={i === set} onClick={() => { setSet(i); setShot(1); }}
            className={`min-h-11 rounded border px-4 text-[12px] ${i === set ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`}>{c.label}</button>
        ))}
      </div>
      <div className="relative mt-4 aspect-video overflow-hidden rounded-lg border border-ink/20 bg-black focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pair.right} alt={`The shot with ${comparison.right}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pair.left} alt={`The same shot with ${comparison.left}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <span aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${split}%` }}>
          <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black">↔</span>
        </span>
        <span className="absolute left-3 top-3 rounded bg-black/75 px-2 py-1 text-[11px] text-white">{comparison.left}</span>
        <span className="absolute right-3 top-3 rounded bg-black/75 px-2 py-1 text-[11px] text-white">{comparison.right}</span>
        <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))}
          aria-label={`Slide between ${comparison.left} and ${comparison.right}`} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
        {comparison.pairs.map((p, i) => (
          <button key={p.id} type="button" aria-pressed={i === shot} aria-label={`Shot ${i + 1}`} onClick={() => setShot(i)}
            className={`h-11 w-11 rounded border ${i === shot ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`}>{i + 1}</button>
        ))}
        <p className="basis-full text-ink/60 md:ml-auto md:basis-auto">{comparison.note}</p>
      </div>
    </div>
  );
}
