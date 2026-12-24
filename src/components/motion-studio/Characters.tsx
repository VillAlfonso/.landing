"use client";

import { useState } from "react";
import { characterSteps, faceMoods, faces } from "@/data/motionStudio";

const pill = (on: boolean) => `min-h-11 rounded border px-4 text-[12px] ${on ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`;

export default function Characters() {
  const [at, setAt] = useState(0);
  const [who, setWho] = useState(0);
  const [mood, setMood] = useState(faceMoods[0]);
  const step = characterSteps[at];
  const face = faces[who];
  return (
    <div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ol className="flex flex-col gap-1">
          {characterSteps.map((s, i) => (
            <li key={s.title}>
              <button type="button" aria-current={i === at ? "step" : undefined} onClick={() => setAt(i)}
                className={`flex min-h-11 w-full items-center gap-3 rounded px-3 text-left text-[12px] ${i === at ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>
                <span className="font-hand text-lg opacity-60">{i + 1}</span>{s.title}
              </button>
            </li>
          ))}
        </ol>
        <div className="overflow-hidden rounded-lg border border-ink/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={step.image} alt={step.alt} width={1120} height={630} loading="lazy" className="aspect-video w-full bg-black object-cover" />
          <div aria-live="polite" className="border-t border-ink/15 bg-paper p-5 lg:min-h-36">
            <h3 className="font-display text-2xl uppercase">{step.title}</h3>
            <p className="mt-3 max-w-2xl text-[13px] leading-7 text-ink/70">{step.body}</p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 items-center gap-6 md:grid-cols-[320px_minmax(0,1fr)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={face.src(mood)} alt={`${face.name} looking ${mood}`} width={480} height={480} loading="lazy" className="aspect-square w-full max-w-80 rounded-lg border border-ink/20" />
        <div>
          <h3 className="font-display text-2xl uppercase">change the face</h3>
          <p className="mt-3 max-w-xl text-[13px] leading-7 text-ink/70">{face.name} has {face.count} expressions in the creator. Here are {faceMoods.length} of them.</p>
          <div role="group" aria-label="Pick a character" className="mt-5 flex flex-wrap gap-2">
            {faces.map((f, i) => <button key={f.id} type="button" aria-pressed={i === who} onClick={() => setWho(i)} className={pill(i === who)}>{f.name}</button>)}
          </div>
          <div role="group" aria-label="Pick an expression" className="mt-3 flex flex-wrap gap-2">
            {faceMoods.map((m) => <button key={m} type="button" aria-pressed={m === mood} onClick={() => setMood(m)} className={pill(m === mood)}>{m}</button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
