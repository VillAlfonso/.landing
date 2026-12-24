"use client";

import { useState } from "react";
import { helpers, skillGroups, skills, type SkillGroup } from "@/data/motionStudio";

export default function Skills() {
  const [group, setGroup] = useState<SkillGroup | "all">("all");
  const [all, setAll] = useState(false);
  const shown = skills.filter((s) => (group === "all" ? all || s.lead : s.group === group));
  return (
    <div>
      <div role="group" aria-label="Filter the skills" className="flex flex-wrap gap-2">
        {(["all", ...skillGroups] as const).map((g) => (
          <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}
            className={`min-h-11 rounded border px-4 text-[12px] ${g === group ? "border-ink bg-ink text-paper" : "border-ink/25 hover:bg-ink/5"}`}>
            {g} <span className="opacity-60">{g === "all" ? skills.length : skills.filter((s) => s.group === g).length}</span>
          </button>
        ))}
      </div>
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {shown.map((s) => (
          <li key={s.name} className="flex flex-col rounded-lg border border-ink/20 p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-xl uppercase">{s.name}</h3>
              <span className={`shrink-0 rounded-full border px-3 py-1 text-[11px] ${s.state === "works" ? "border-ink bg-ink text-paper" : s.state === "helps" ? "border-ink" : "border-dashed border-ink/60"}`}>{s.state}</span>
            </div>
            <p className="mt-3 text-[14px] leading-6">{s.bottleneck}</p>
            {s.quote && <p className="mt-2 font-hand text-xl leading-6 text-ink/55">me: &ldquo;{s.quote}&rdquo;</p>}
            <dl className="mt-4 grid gap-x-4 gap-y-2 border-t border-ink/15 pt-4 text-[12px] leading-6 text-ink/70 sm:grid-cols-[80px_1fr]">
              <dt className="text-ink/45">the fix</dt><dd>{s.fix}</dd>
              <dt className="text-ink/45">so far</dt><dd>{s.result}</dd>
            </dl>
          </li>
        ))}
      </ul>
      {group === "all" && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="mt-5 min-h-11 rounded border border-ink/25 px-4 text-[12px] hover:bg-ink/5">{all ? "show fewer ↑" : `show all ${skills.length} skills ↓`}</button>}
      <p className="mt-6 text-[12px] leading-6 text-ink/65">
        The boring steps go to cheaper models so I don&apos;t burn usage on them:{" "}
        {helpers.map((h, i) => <span key={h.name}><strong className="font-medium text-ink">{h.name}</strong> ({h.model}) {h.job}{i < helpers.length - 1 ? ", " : "."}</span>)}
      </p>
    </div>
  );
}
