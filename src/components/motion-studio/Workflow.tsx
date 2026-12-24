"use client";

import { useState } from "react";
import { flowSteps, startPaths, type StartPath } from "@/data/motionStudio";

export default function Workflow() {
  const [path, setPath] = useState<StartPath>("voice");
  const [current, setCurrent] = useState("record");
  const steps = flowSteps.filter((s) => !s.only || s.only === path);
  const at = Math.max(0, steps.findIndex((s) => s.id === current));
  const step = steps[at];

  const choose = (next: StartPath) => {
    setPath(next);
    setCurrent(flowSteps.find((s) => !s.only || s.only === next)!.id);
  };

  return (
    <div>
      <div role="group" aria-label="How the video starts" className="grid gap-3 sm:grid-cols-2">
        {startPaths.map((p) => (
          <button key={p.id} type="button" aria-pressed={path === p.id} onClick={() => choose(p.id)}
            className={`rounded-lg border p-5 text-left ${path === p.id ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`}>
            <span className="block font-display text-xl uppercase">{p.label}</span>
            <span className="mt-1 block font-hand text-xl opacity-70">{p.hint}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ol className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0 lg:pb-0">
          {steps.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button type="button" onClick={() => setCurrent(s.id)} aria-current={i === at ? "step" : undefined}
                className={`relative flex min-h-11 w-full items-center gap-3 rounded px-3 py-2 text-left text-[12px] ${i === at ? "bg-ink/10" : "text-ink/60 hover:bg-ink/5 hover:text-ink"}`}>
                <span className="w-6 font-hand text-xl text-ink/45">{i + 1}</span>
                <span className="whitespace-nowrap lg:whitespace-normal">{s.title}</span>
                {s.stop && <span title="Waits for my OK" className="ml-auto h-2 w-2 shrink-0 rounded-full bg-ink"><span className="sr-only">waits for my OK</span></span>}
              </button>
            </li>
          ))}
        </ol>

        <div className="flex min-w-0 flex-col rounded-lg border border-ink/20 p-5 md:p-8 lg:min-h-[620px]">
          <div aria-live="polite">
            <p className="text-[11px] text-ink/50">step {at + 1} of {steps.length} · {step.who}</p>
            <h3 className="mt-2 font-display text-3xl uppercase">{step.title}</h3>
            <p className="mt-4 max-w-2xl text-[13px] leading-7 text-ink/70">{step.body}</p>
            {step.stop && <p className="mt-4 inline-block -rotate-1 border-2 border-ink px-3 py-1 font-hand text-xl">stop: {step.stop}</p>}
            <div className={`mt-6 grid grid-cols-1 items-start gap-5 ${step.image ? "xl:grid-cols-2" : ""}`}>
              <div className="min-w-0">
                <p className="text-[11px] text-ink/50">{step.outLabel}</p>
                <pre className="mt-2 overflow-x-auto rounded border border-ink/15 bg-ink/5 p-4 text-[11px] leading-6">{step.out}</pre>
              </div>
              {step.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={step.image} alt={step.imageAlt} loading="lazy" className="w-full rounded border border-ink/20" />
              )}
            </div>
          </div>
          <div className="mt-auto flex items-center justify-between gap-3 pt-8 text-[12px]">
            <button type="button" disabled={at === 0} onClick={() => setCurrent(steps[at - 1].id)} className="min-h-11 shrink-0 rounded border border-ink/25 px-4 hover:bg-ink/5 disabled:opacity-30">← back</button>
            {at < steps.length - 1
              ? <button type="button" onClick={() => setCurrent(steps[at + 1].id)} className="min-h-11 rounded bg-ink px-4 text-paper hover:opacity-85">next: {steps[at + 1].title.toLowerCase()} →</button>
              : <button type="button" onClick={() => setCurrent(steps[0].id)} className="min-h-11 rounded bg-ink px-4 text-paper hover:opacity-85">start the next video ↺</button>}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-ink/50"><span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-ink" />a dot means the studio waits for my OK</p>
    </div>
  );
}
