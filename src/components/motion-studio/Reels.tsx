"use client";

import { useState } from "react";
import { reels } from "@/data/motionStudio";
import FramePlayer from "./FramePlayer";

export default function Reels() {
  const [id, setId] = useState(reels[0].id);
  const reel = reels.find((r) => r.id === id)!;
  return (
    <div>
      <div role="group" aria-label="Pick a video" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {reels.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.id === id} onClick={() => setId(r.id)}
            className={`overflow-hidden rounded border text-left ${r.id === id ? "border-ink ring-1 ring-ink" : "border-ink/20 opacity-70 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.frames[0].src} alt="" loading="lazy" className="aspect-video w-full bg-black object-cover" />
            <span className="block px-3 py-2 text-[11px]">{r.title}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <FramePlayer key={reel.id} frames={reel.frames} title={reel.title} />
        <div>
          <p className="text-[11px] text-ink/50">{reel.kind}</p>
          <h3 className="mt-2 font-display text-3xl uppercase">{reel.title}</h3>
          <p className="mt-2 text-[12px] text-ink/60">{reel.facts}</p>
          <p className="mt-4 text-[13px] leading-7 text-ink/70">{reel.body}</p>
          {reel.credits && (
            <p className="mt-4 text-[11px] leading-5 text-ink/60">
              Photos:{" "}
              {reel.credits.map((c, i) => (
                <span key={c.href}>
                  {i > 0 && ", "}
                  <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{c.photo}</a> by {c.by}
                  {c.licence && <> (<a href={c.licence.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{c.licence.name}</a>)</>}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
