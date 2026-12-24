"use client";

import { useEffect, useState } from "react";

export type Frame = { src: string; label: string };

/** Steps through previz stills. Play is a slideshow, so it never starts by itself. */
export default function FramePlayer({ frames, title, speed = 1300 }: { frames: Frame[]; title: string; speed?: number }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frame = frames[at];

  useEffect(() => {
    const next = new Image();
    next.src = frames[(at + 1) % frames.length].src;
    if (!playing) return;
    const timer = setTimeout(() => setAt((at + 1) % frames.length), speed);
    return () => clearTimeout(timer);
  }, [at, playing, frames, speed]);

  const go = (to: number) => { setPlaying(false); setAt((to + frames.length) % frames.length); };

  return (
    <div className="overflow-hidden rounded-lg border border-ink/20">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={frame.src} alt={`${title}: ${frame.label}`} width={1120} height={630} loading="lazy" className="aspect-video w-full bg-black object-cover" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-ink/15 bg-paper p-4 text-[12px]">
        <div className="flex gap-2">
          <button type="button" onClick={() => go(at - 1)} aria-label="Previous frame" className="h-10 w-10 rounded border border-ink/25 hover:bg-ink/5">←</button>
          <button type="button" onClick={() => setPlaying(!playing)} className="h-10 w-20 rounded border border-ink/25 hover:bg-ink/5">{playing ? "pause" : "play"}</button>
          <button type="button" onClick={() => go(at + 1)} aria-label="Next frame" className="h-10 w-10 rounded border border-ink/25 hover:bg-ink/5">→</button>
        </div>
        <input type="range" min={0} max={frames.length - 1} value={at} onChange={(e) => go(Number(e.target.value))} aria-label={`Scrub ${title}`} aria-valuetext={frame.label} className="h-10 min-w-32 flex-1 cursor-pointer accent-ink" />
        <p className="w-full text-ink/65 md:w-64 md:text-right">{frame.label} <span className="text-ink/40">{at + 1}/{frames.length}</span></p>
      </div>
    </div>
  );
}
