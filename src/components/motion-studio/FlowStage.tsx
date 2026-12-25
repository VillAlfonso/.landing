"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { opening, shots, words } from "@/data/benifferOpening";
import { buildSteps, drafts, flow, lenses, lights, people } from "@/data/motionFlow";
import type { Actor, FlowScene, Light, View } from "./three/flowScene";
import type { PersonId } from "./three/person";
import { useStage } from "./useStage";

const pill = (on = false) => `min-h-11 rounded border px-4 text-[12px] disabled:opacity-30 ${on ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`;
const small = "text-[11px] text-ink/50";
const START_SHOT = 7;

/** The plan's line with the parts the visitor changed swapped in. */
function lineWith(light: Light, lens: number, who: PersonId) {
  const card = { beniffer: "B07", suzu: "S07", hana: "H07", kyu: "K07" }[who];
  return shots[START_SHOT].line.replace("light=pm", `light=${light}`).replace("lens=35", `lens=${lens}`).replace("B07", card);
}

function Line({ now, was }: { now: string; was?: string }) {
  const old = was?.split(" ") ?? [];
  return (
    <pre className="whitespace-pre-wrap break-words rounded border border-ink/15 bg-ink/5 p-4 text-[11px] leading-6">
      {now.split(" ").map((w, i) => was && w !== old[i] ? <span key={i}><mark className="bg-ink px-1 text-paper">{w}</mark> </span> : `${w} `)}
    </pre>
  );
}

export default function FlowStage() {
  const [at, setAt] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [approved, setApproved] = useState(false);
  const [own, setOwn] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [listening, setListening] = useState(true);
  const [shot, setShot] = useState(START_SHOT);
  const [built, setBuilt] = useState(0);
  const [who, setWho] = useState<Actor>("her");
  const [her, setHer] = useState<PersonId>("beniffer");
  const [possessed, setPossessed] = useState(false);
  const [view, setView] = useState<View>("behind");
  const [running, setRunning] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [take, setTake] = useState(0);
  const [light, setLight] = useState<Light>("pm");
  const [lens, setLens] = useState(35);
  const [exporting, setExporting] = useState<"no" | "rolling" | "done">("no");
  const wrap = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLOListElement>(null);
  const keys = useRef(new Set<string>());
  const pad = useRef({ x: 0, y: 0 });
  const fast = useRef(false);
  const step = flow[at];

  const { canvas, stage, state } = useStage<FlowScene>(async (el) => {
    const [{ FlowScene: Scene }, { canUseWebGL }] = await Promise.all([import("./three/flowScene"), import("./three/person")]);
    if (!canUseWebGL()) return null;
    await document.fonts.ready;
    const scene = new Scene(el, drafts, drafts.flatMap((d) => d.became ?? []), {
      time: setSeconds,
      take: (s) => {
        if (s < 0) { setTake(Math.floor(-s * 10) / 10); return; }
        setPossessed(false); setTake(s); setPlaying(s > 0);
      },
      loop: () => setExporting((e) => (e === "rolling" ? "done" : e)),
    });
    void scene.loadPeople().catch((e) => console.warn("The characters did not load", e));
    return scene;
  });
  const ready = state === "ready";

  const go = useCallback((i: number) => {
    setAt(i); setPossessed(false); setPlaying(false); setExporting("no"); setListening(true);
    if (flow[i].id === "previz") setTake(0);
    if (i >= 5) setBuilt(buildSteps.length);
    stage.current?.go(flow[i].id);
    stage.current?.listen(true);
    if (flow[i].id === "build") { setBuilt(0); stage.current?.build(0); }
    else if (i >= 5) stage.current?.build(buildSteps.length);
  }, [stage]);

  // from the buttons at the bottom, the new step should start at its top
  const turnTo = (i: number) => {
    if (at === flow.length - 1 && i === 0) { setRejected(0); setApproved(false); stage.current?.setScript(0, false); }
    go(i);
    if (strip.current && strip.current.getBoundingClientRect().top < 0) strip.current.scrollIntoView();
  };

  // the street puts itself together, one part at a time
  useEffect(() => {
    if (!ready || step.id !== "build" || built > 0) return;
    let n = 0;
    const timer = setInterval(() => {
      n += 1; setBuilt(n); stage.current?.build(n);
      if (n >= buildSteps.length) clearInterval(timer);
    }, 750);
    return () => clearInterval(timer);
    // only on entering the step: the timer owns the count from there
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, step.id]);

  const steer = useCallback(() => {
    const k = keys.current, x = (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0), y = (k.has("w") ? 1 : 0) - (k.has("s") ? 1 : 0);
    stage.current?.drive(x || pad.current.x, y || pad.current.y, fast.current || k.has("shift"));
  }, [stage]);
  const letGo = () => { keys.current.clear(); pad.current = { x: 0, y: 0 }; steer(); };
  const possess = () => {
    letGo(); setTake(0); setPossessed(true); setPlaying(false);
    stage.current?.possess(who);
    wrap.current?.focus({ preventScroll: true });
    const box = wrap.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) wrap.current?.scrollIntoView({ block: "center" });
  };
  const release = () => { letGo(); stage.current?.release(); };
  const key = (e: React.KeyboardEvent, down: boolean) => {
    if (!possessed) return;
    if (down && e.key === "Escape") { release(); return; }
    const k = ({ arrowup: "w", arrowdown: "s", arrowleft: "a", arrowright: "d" } as Record<string, string>)[e.key.toLowerCase()] ?? e.key.toLowerCase();
    if (!["w", "a", "s", "d", "shift"].includes(k)) return;
    e.preventDefault();
    if (down) keys.current.add(k); else keys.current.delete(k);
    steer();
  };

  // dragging people, or the empty space to look around
  const dragging = useRef<{ id: number; actor: Actor | null; x: number; y: number } | null>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    // a finger on a person moves the person, a finger anywhere else still scrolls the page
    const hold = (e: TouchEvent) => { const t = e.touches[0]; if (e.touches.length === 1 && stage.current?.pick(t.clientX, t.clientY)) e.preventDefault(); };
    el.addEventListener("touchstart", hold, { passive: false });
    return () => el.removeEventListener("touchstart", hold);
  }, [canvas, stage]);
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready || possessed) return;
    const actor = stage.current!.pick(e.clientX, e.clientY);
    if (actor) { setWho(actor); stage.current!.choose(actor); }
    dragging.current = { id: e.pointerId, actor, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragging.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.actor) { stage.current?.drag(d.actor, e.clientX, e.clientY); setTake(0); setPlaying(false); }
    else stage.current?.orbit(e.clientX - d.x, e.pointerType === "touch" ? 0 : e.clientY - d.y);
    d.x = e.clientX; d.y = e.clientY;
  };
  const up = () => { dragging.current = null; };

  const stickTo = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    const n = Math.max(1, Math.hypot(x, y));
    pad.current = { x: x / n, y: y / n };
    e.currentTarget.style.setProperty("--x", `${(x / n) * 32}px`); e.currentTarget.style.setProperty("--y", `${(-y / n) * 32}px`);
    steer();
  };
  const stickOff = (e: React.PointerEvent<HTMLDivElement>) => {
    pad.current = { x: 0, y: 0 };
    e.currentTarget.style.setProperty("--x", "0px"); e.currentTarget.style.setProperty("--y", "0px");
    steer();
  };

  const word = words.find(([a, b]) => seconds >= a && seconds < b);
  const herName = people.find((p) => p.id === her)!.name;
  const draft = drafts[rejected];

  const change = (l: Light, mm: number, person: PersonId) => {
    setLight(l); setLens(mm); setHer(person);
    if (l !== light) stage.current?.setLight(l);
    if (mm !== lens) stage.current?.setLens(mm);
    if (person !== her) void stage.current?.swap(person).catch(() => setHer(her));
  };

  return (
    <div>
      <ol ref={strip} className="grid scroll-mt-24 grid-cols-4 gap-2 md:grid-cols-8">
        {flow.map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => go(i)} aria-current={i === at ? "step" : undefined} style={{ "--c": s.color } as React.CSSProperties}
              className={`group flex w-full cursor-pointer flex-col items-start gap-1.5 whitespace-nowrap rounded-lg border-2 border-(--c) p-2 text-left text-[11px] max-sm:px-1.5 sm:text-[12px] font-medium transition-transform motion-safe:hover:-translate-y-1 ${i === at ? "bg-(--c) text-[#17150f]" : "bg-(--c)/12 hover:bg-(--c)/30"}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded font-display text-lg leading-none ${i === at ? "bg-[#17150f] text-(--c)" : "bg-(--c) text-[#17150f]"}`}>{i + 1}</span>{s.short}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <div className="lg:col-start-2 lg:row-start-1">
          <p className="inline-block rounded px-2 py-1 text-[11px] font-medium text-[#17150f]" style={{ background: step.color }}>step {at + 1} of {flow.length} · {step.who}</p>
          <h3 className="mt-2 font-display text-3xl uppercase">{step.title}</h3>
          <p className="mt-3 text-[13px] leading-6 text-ink/70">{step.body}</p>
        </div>

        <div ref={wrap} tabIndex={-1} onKeyDown={(e) => key(e, true)} onKeyUp={(e) => key(e, false)} onBlur={(e) => { if (possessed && !e.currentTarget.contains(e.relatedTarget)) letGo(); }}
          className="relative h-[400px] overflow-hidden rounded-lg border border-ink/20 outline-none sm:h-[480px] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[620px]">
          <canvas ref={canvas} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}
            role="img" aria-label={`3D scene for step ${at + 1}, ${step.title}. The text and buttons below say the same thing.`}
            className={`block h-full w-full ${step.id === "previz" && !possessed ? "cursor-grab active:cursor-grabbing" : ""}`} style={{ touchAction: "pan-y" }} />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-paper p-6 text-center">
              {state === "failed" ? (
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/motion-studio/beniffer-sh010.webp" alt="Beniffer on the red climbing tower, in the previz" className="mx-auto max-h-72 rounded border border-ink/20" />
                  <p className="mt-4 text-[12px] text-ink/60">Your browser can&apos;t show the 3D part, but every step is still written out here.</p>
                </div>
              ) : <p className="font-hand text-2xl text-ink/50">setting up the scene...</p>}
            </div>
          )}
          {ready && possessed && (
            <>
              <p className="pointer-events-none absolute left-3 top-3 rounded bg-black/75 px-3 py-2 text-[11px] text-white">
                <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-white" />recording {take.toFixed(1)}s <span className="hidden sm:inline">· W A S D or the arrows, Shift to run, Esc to stop</span>
              </p>
              <div onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); stickTo(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === "touch") stickTo(e); }} onPointerUp={stickOff} onPointerCancel={stickOff}
                aria-hidden="true" className="absolute bottom-4 left-4 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-white/50 bg-black/35">
                <span className="h-12 w-12 rounded-full bg-white/80" style={{ transform: "translate(var(--x, 0px), var(--y, 0px))" }} />
              </div>
              <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2">
                <button type="button" aria-pressed={running} onClick={() => { fast.current = !running; setRunning(!running); steer(); wrap.current?.focus({ preventScroll: true }); }}
                  className={`min-h-11 rounded px-4 text-[12px] ${running ? "bg-white text-black" : "bg-black/70 text-white"}`}>run</button>
                <button type="button" onClick={() => { const n = ({ behind: "eyes", eyes: "front", front: "behind" } as const)[view]; setView(n); stage.current?.setView(n); wrap.current?.focus({ preventScroll: true }); }}
                  className="min-h-11 rounded bg-black/70 px-4 text-[12px] text-white">camera: {{ behind: "behind", eyes: "their eyes", front: "in front" }[view]}</button>
                <button type="button" onClick={release} className="min-h-11 rounded bg-white px-4 text-[12px] text-black">stop and keep it</button>
              </div>
            </>
          )}
          {ready && step.id === "export" && (
            <p className="pointer-events-none absolute left-3 top-3 rounded bg-black/75 px-3 py-2 text-[11px] text-white">
              {exporting === "rolling" ? "rolling..." : "the film camera"}
            </p>
          )}
          {ready && step.id === "previz" && !possessed && <p className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/75 px-3 py-2 text-[11px] text-white">drag a person to move them</p>}
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-8 lg:col-start-2 lg:row-start-2">
          <div>
            {step.id === "script" && (
              <div aria-live="polite">
                <p className={small}>{draft.from}</p>
                <p className="mt-2 text-[13px] leading-7">{draft.lines[1]}</p>
                {draft.said ? (
                  <button type="button" className={`${pill(true)} mt-4`} onClick={() => { setRejected(rejected + 1); stage.current?.setScript(rejected + 1, false); }}>send it back</button>
                ) : approved ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <p className="text-[12px]">Good. Now it needs a voice.</p>
                    <button type="button" className={pill()} onClick={() => { setRejected(0); setApproved(false); stage.current?.setScript(0, false); }}>do it again ↺</button>
                  </div>
                ) : (
                  <button type="button" className={`${pill(true)} mt-4`} onClick={() => { setApproved(true); stage.current?.setScript(rejected, true); }}>this one&apos;s excellent</button>
                )}
                {rejected > 0 && (
                  <div className="mt-5 border-t border-ink/15 pt-4 text-[12px] leading-6 text-ink/70">
                    <p>what I said: <span className="font-hand text-xl text-ink">&quot;{drafts[rejected - 1].said}&quot;</span></p>
                    <p>{drafts[rejected - 1].became!.kind}: <strong className="text-ink">{drafts[rejected - 1].became!.name}</strong>. {drafts[rejected - 1].became!.does}</p>
                  </div>
                )}
                <p className={`mt-4 ${small}`}>Real complaints of mine, from three different scripts.</p>
              </div>
            )}

            {step.id === "voice" && (
              <div>
                <div role="group" aria-label="Who reads it" className="flex flex-wrap gap-2">
                  <button type="button" aria-pressed={own} onClick={() => { setOwn(true); stage.current?.setVoice(true); }} className={pill(own)}>I read it</button>
                  <button type="button" aria-pressed={!own} onClick={() => { setOwn(false); stage.current?.setVoice(false); }} className={pill(!own)}>Qwen3-TTS reads it</button>
                </div>
                <p aria-live="polite" className="mt-5 text-[13px] leading-7 text-ink/70">{own
                  ? "Bad takes and long silences are fine. The studio cleans up the noise, and dead air over a second gets cut down to a normal pause."
                  : "I can describe a voice, save it and use it again. Lines in quotes get read in that character's own voice."}</p>
                <p className={`mt-4 ${small}`}>There&apos;s no sound here. The bars follow when words were said, their height is just drawn.</p>
              </div>
            )}

            {step.id === "words" && (
              <div>
                <div className="flex min-h-16 flex-wrap items-baseline justify-between gap-x-6">
                  <p className="font-display text-4xl">{word ? word[2] : "..."}</p>
                  <p className="text-[13px] tabular-nums">{word ? `${word[0].toFixed(3)}s to ${word[1].toFixed(3)}s` : "a pause"}</p>
                </div>
                <label className="mt-4 block text-[11px] text-ink/50">
                  drag through the opening of Beniffer
                  <input type="range" min={0} max={opening} step={0.01} value={seconds} aria-valuetext={`${seconds.toFixed(2)} seconds${word ? `, ${word[2]}` : ""}`}
                    onChange={(e) => { setSeconds(+e.target.value); setListening(false); stage.current?.seek(+e.target.value); }} className="mt-2 h-11 w-full accent-ink" />
                </label>
                <button type="button" className={pill()} onClick={() => { stage.current?.listen(!listening); setListening(!listening); }}>{listening ? "pause" : "play"}</button>
                <p className={`mt-4 ${small}`}>{words.length} words in {opening} seconds, straight from the studio&apos;s file.</p>
              </div>
            )}

            {step.id === "compose" && (
              <div>
                <div role="group" aria-label="Pick a shot" className="flex flex-wrap gap-2">
                  {shots.map((s, i) => <button key={s.id} type="button" aria-pressed={i === shot} onClick={() => { setShot(i); stage.current?.pickShot(i); }} className={`${pill(i === shot)} !px-3`}>{s.id}</button>)}
                </div>
                <div aria-live="polite" className="mt-5">
                  <p className="mb-3 text-[13px] leading-6">{shots[shot].note}. <span className="text-ink/50">Starts at {shots[shot].at.toFixed(3)}s.</span></p>
                  <Line now={shots[shot].line} />
                </div>
                <p className={`mt-3 ${small}`}>The words in quotes are what the shot waits for. Beniffer has 237 of these lines.</p>
              </div>
            )}

            {step.id === "build" && (
              <div>
                <ol className="space-y-1">
                  {buildSteps.map((b, i) => (
                    <li key={b}><button type="button" aria-pressed={built > i} onClick={() => { setBuilt(i + 1); stage.current?.build(i + 1); }}
                      className={`min-h-11 w-full rounded border px-4 text-left text-[12px] ${built > i ? "border-ink bg-ink text-paper" : "border-ink/20 hover:bg-ink/5"}`}>{i + 1}. {b}</button></li>
                  ))}
                </ol>
                <p className={`mt-3 ${small}`}>Tap one to stop the build there.</p>
              </div>
            )}

            {step.id === "previz" && (
              <div>
                <div role="group" aria-label="Pick a person" className="flex flex-wrap gap-2">
                  {(["her", "kyu"] as const).map((a) => <button key={a} type="button" disabled={possessed} aria-pressed={who === a} onClick={() => { setWho(a); stage.current?.choose(a); }} className={pill(who === a)}>{a === "her" ? herName : "Kyu"}</button>)}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {possessed
                    ? <button type="button" onClick={release} className={pill(true)}>stop and keep it</button>
                    : <button type="button" disabled={!ready} onClick={possess} className={pill(true)}>possess {who === "her" ? herName : "Kyu"}</button>}
                  <button type="button" disabled={possessed} onClick={() => { setTake(0); setPlaying(false); stage.current?.turn(30); }} className={pill()} aria-label="Turn left">↺ turn</button>
                  <button type="button" disabled={possessed} onClick={() => { setTake(0); setPlaying(false); stage.current?.turn(-30); }} className={pill()} aria-label="Turn right">turn ↻</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/15 pt-3">
                  <button type="button" disabled={possessed || !ready} onClick={() => { stage.current?.play(!playing); setPlaying(!playing); }} className={pill()}>{playing ? "stop" : "play the shot"}</button>
                  <button type="button" disabled={possessed} onClick={() => { setTake(0); setPlaying(false); stage.current?.reset(); }} className={pill()}>put everything back</button>
                </div>
                <p aria-live="polite" className="mt-4 text-[13px] leading-7 text-ink/70">
                  {possessed ? "You're them now. Walk the shot the way you want it, then stop." : take > 0 && playing ? `That was your take, ${take.toFixed(1)} seconds. It plays in the shot now.` : "The small picture in the corner is what the film camera sees."}
                </p>
              </div>
            )}

            {step.id === "change" && (
              <div>
                <p className={small}>notes I could leave on this shot</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {lights.map((l) => <button key={l.id} type="button" aria-pressed={light === l.id} onClick={() => change(l.id, lens, her)} className={pill(light === l.id)}>{l.ask}</button>)}
                </div>
                <div role="group" aria-label="The lens" className="mt-3 flex flex-wrap gap-2">
                  {lenses.map((mm) => <button key={mm} type="button" aria-pressed={lens === mm} onClick={() => change(light, mm, her)} className={pill(lens === mm)}>{mm} mm</button>)}
                </div>
                <div role="group" aria-label="Who walks past" className="mt-3 flex flex-wrap gap-2">
                  {people.filter((p) => p.id !== "kyu").map((p) => <button key={p.id} type="button" aria-pressed={her === p.id} onClick={() => change(light, lens, p.id)} className={pill(her === p.id)}>{p.name}</button>)}
                </div>
                <div aria-live="polite" className="mt-5"><Line now={lineWith(light, lens, her)} was={shots[START_SHOT].line} /></div>
              </div>
            )}

            {step.id === "export" && (
              <div>
                <div className="relative aspect-video w-full max-w-80 border-2 border-ink" role="img" aria-label="4K has four times the pixels of 1080p, and more than twice those of 2K">
                  <span className="absolute right-2 top-1 text-[11px]">4K · 3840 x 2160</span>
                  <span className="absolute bottom-0 left-0 h-[66.7%] w-[66.7%] border-r border-t border-ink/50 p-1 pl-2 text-[11px] text-ink/70">2K · 2560 x 1440</span>
                  <span className="absolute bottom-0 left-0 h-1/2 w-1/2 border-r border-t border-ink/30 bg-ink/5 p-1 pl-2 text-[11px] text-ink/50">1080p</span>
                </div>
                <button type="button" disabled={!ready || exporting === "rolling"} onClick={() => { setExporting("rolling"); stage.current?.play(true); }} className={`${pill(true)} mt-5`}>Export 4K</button>
                <p aria-live="polite" className="mt-4 text-[13px] leading-7 text-ink/70">
                  {exporting === "done" ? "That's your shot. The button here is only for show, so nothing was saved." : exporting === "rolling" ? "Playing your shot through the film camera." : "It plays the shot you just set up, with your changes in it."}
                </p>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button type="button" disabled={at === 0} onClick={() => turnTo(at - 1)} className={pill()}>← back</button>
            <button type="button" onClick={() => turnTo((at + 1) % flow.length)} className="min-h-11 flex-1 rounded px-4 text-[12px] font-medium text-[#17150f] hover:brightness-95" style={{ background: flow[(at + 1) % flow.length].color }}>
              {at === flow.length - 1 ? "make another one ↺" : `next: ${flow[at + 1].short} →`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
