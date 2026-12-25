"use client";

import { useRef, useState } from "react";
import { moods, moves, people } from "@/data/motionFlow";
import type { Move } from "./three/person";
import type { ViewerScene } from "./three/viewerScene";
import { useStage } from "./useStage";

const pill = (on = false) => `min-h-11 rounded border px-4 text-[12px] ${on ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`;
const over = "min-h-11 rounded border border-ink/25 bg-paper px-4 text-[12px] hover:border-ink";
const portraits: Record<string, string> = Object.fromEntries(people.map((p) => [p.id, `/motion-studio/people/${p.id}.webp`]));

export default function People() {
  const [at, setAt] = useState(0);
  const [mood, setMood] = useState(people[0].mood);
  const [move, setMove] = useState<Move>(people[0].move);
  const [close, setClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const person = people[at];
  const drag = useRef<number | null>(null);

  const { canvas, stage, state } = useStage<ViewerScene>(async (el) => {
    const [{ ViewerScene: Scene }, { canUseWebGL }] = await Promise.all([import("./three/viewerScene"), import("./three/person")]);
    if (!canUseWebGL()) return null;
    const scene = new Scene(el);
    await scene.show(people[0].id, people[0].mood, people[0].move);
    return scene;
  });
  const ready = state === "ready";

  const pick = async (i: number) => {
    const p = people[i];
    setAt(i); setMood(p.mood); setMove(p.move);
    if (!stage.current) return;
    setBusy(true);
    try { if (await stage.current.show(p.id, p.mood, p.move)) setBusy(false); }
    catch (e) { console.warn("That character did not load", e); setBusy(false); }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <div className="relative h-[480px] overflow-hidden rounded-lg border border-ink/20 lg:h-[640px]">
        <canvas ref={canvas} role="img" aria-label={`${person.name} in 3D. Use the turn buttons to see the other sides.`}
          onPointerDown={(e) => { drag.current = e.clientX; stage.current?.hold(true); e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (drag.current === null) return; stage.current?.turn((e.clientX - drag.current) * 0.01); drag.current = e.clientX; }}
          onPointerUp={() => { drag.current = null; stage.current?.hold(false); }} onPointerCancel={() => { drag.current = null; stage.current?.hold(false); }}
          className="block h-full w-full cursor-grab active:cursor-grabbing" style={{ touchAction: "pan-y" }} />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portraits[person.id]} alt={`${person.name}, full body`} loading="lazy" className="h-full w-full object-contain" />
          </div>
        )}
        {busy && <p className="absolute left-4 top-3 font-hand text-2xl text-ink/50">getting {person.name}...</p>}
        {ready && (
          <div className="absolute inset-x-3 bottom-3 flex justify-between gap-2">
            <div className="flex gap-2">
              <button type="button" aria-label="Turn left" onClick={() => stage.current?.turn(-0.5)} className={over}>↺</button>
              <button type="button" aria-label="Turn right" onClick={() => stage.current?.turn(0.5)} className={over}>↻</button>
            </div>
            <button type="button" aria-pressed={close} onClick={() => { stage.current?.setClose(!close); setClose(!close); }} className={over}>{close ? "full body" : "closer"}</button>
          </div>
        )}
      </div>

      <div>
        <div role="group" aria-label="Pick a character" className="flex flex-wrap gap-2">
          {people.map((p, i) => <button key={p.id} type="button" aria-pressed={i === at} onClick={() => void pick(i)} className={pill(i === at)}>{p.name}</button>)}
        </div>
        <div aria-live="polite" className="mt-8 lg:min-h-44">
          <h3 className="font-display text-5xl uppercase">{person.name}</h3>
          <p className="mt-2 text-[11px] text-ink/50">from {person.from}</p>
          <p className="mt-4 max-w-xl text-[13px] leading-7 text-ink/70">{person.body}</p>
        </div>
        {ready && (
          <>
            <h4 className="mt-6 text-[12px] font-semibold">face</h4>
            <div role="group" aria-label="Pick a face" className="mt-2 flex flex-wrap gap-2">
              {moods.map(([id, label]) => <button key={id} type="button" aria-pressed={id === mood} onClick={() => { setMood(id); void stage.current?.setMood(id); }} className={pill(id === mood)}>{label}</button>)}
            </div>
            <h4 className="mt-6 text-[12px] font-semibold">pose</h4>
            <div role="group" aria-label="Pick a pose" className="mt-2 flex flex-wrap gap-2">
              {moves.filter(([id]) => id !== "wind" || person.id === "hana").map(([id, label]) => <button key={id} type="button" aria-pressed={id === move} onClick={() => { setMove(id); stage.current?.setMove(id); }} className={pill(id === move)}>{label}</button>)}
            </div>
          </>
        )}
        <p className="mt-6 text-[11px] leading-6 text-ink/50">These are lighter copies of the models in the videos, made for the site.</p>
      </div>
    </div>
  );
}
