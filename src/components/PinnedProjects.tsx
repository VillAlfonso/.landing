import Link from "next/link";
import { projects } from "@/data/projects";
import { projectDetails } from "@/data/projectDetails";
import TechChip from "./TechChip";
import showcaseMedia from "@/data/showcaseMedia.json";

export default function PinnedProjects() {
  return <div className="mt-6 grid gap-6 md:grid-cols-2">
    {projects.filter((p) => p.pinned).map((p) => {
      const media = (showcaseMedia as Record<string, { src: string; poster?: string; caption: string; role?: string }[]>)[p.slug]?.find((m) => m.role === "hero");
      return <Link key={p.slug} href={`/projects/${p.slug}`} className="group block overflow-hidden rounded-lg border border-ink/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {media && <img src={projectDetails[p.slug]?.image ?? media.poster ?? media.src} alt={media.caption} className="aspect-[16/10] w-full border-b border-ink/15 bg-ink/5 object-cover object-top" loading="lazy" />}
        <div className="p-6">
          <p className="text-[11px] text-ink/45">{p.year}</p>
          <h3 className="mt-3 break-words font-display text-2xl uppercase">{p.title}</h3>
          <p className="mt-3 text-[12px] leading-6 text-ink/65">{p.description}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">{p.tech.slice(0, 5).map((t) => <TechChip key={t} id={t} />)}</div>
        </div>
      </Link>;
    })}
  </div>;
}
