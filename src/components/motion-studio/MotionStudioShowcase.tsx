import Reveal from "@/components/Reveal";
import SectionHeader from "@/components/SectionHeader";
import { swing } from "@/data/motionStudio";
import Characters from "./Characters";
import FramePlayer from "./FramePlayer";
import Reels from "./Reels";
import Skills from "./Skills";
import StyleSwitch from "./StyleSwitch";
import Workflow from "./Workflow";

const intro = "mb-6 max-w-3xl text-[13px] leading-7 text-ink/70";
const anchor = "scroll-mt-24";

export default function MotionStudioShowcase() {
  return (
    <div className="mt-12 space-y-24">
      <nav aria-label="On this page" className="flex flex-wrap gap-x-6 gap-y-2 border-y border-ink/15 py-4 text-[12px]">
        {[["videos", "the videos"], ["workflow", "how a video gets made"], ["characters", "how a character gets made"], ["styles", "one story, two looks"], ["skills", "the skills"], ["app", "inside the app"]].map(([id, label]) =>
          <a key={id} href={`#${id}`} className="py-1 underline decoration-ink/30 underline-offset-4 hover:decoration-ink">{label}</a>)}
      </nav>

      <section id="videos" className={anchor}>
        <SectionHeader title="the videos" note="scrub through them" />
        <p className={intro}>These are screenshots from the previz, the live preview I review before exporting anything. They&apos;re works in progress and samples, so you&apos;ll see some rough edges. Photos, clips and logos in the news videos belong to their owners.</p>
        <Reels />
      </section>

      <section id="workflow" className={anchor}>
        <SectionHeader title="how a video gets made" note="pick how it starts" />
        <p className={intro}>Sometimes I just hit record. Sometimes I only have a topic and Claude drafts a script for me to fix. After that, both go down the same road.</p>
        <Workflow />
      </section>

      <section id="characters" className={anchor}>
        <SectionHeader title="how a character gets made" note="in the character creator" />
        <p className={intro}>The 3D people come out of a small character creator I had built for the studio. It runs in the browser like everything else.</p>
        <Characters />
      </section>

      <section id="styles" className={anchor}>
        <SectionHeader title="one story, two looks" note="drag it" />
        <p className={intro}>The plan says what happens. The style says how it&apos;s drawn. So I can keep the story and swap the look.</p>
        <StyleSwitch />
      </section>

      <section id="skills" className={anchor}>
        <SectionHeader title="the skills" note="most started as a problem" />
        <p className={intro}>A skill is a written guide Claude reads before it does a job, sometimes with code that enforces it. Most of these exist because I got tired of giving the same correction twice. Not all of them are finished, so I marked which ones still need work.</p>
        <Skills />
        <Reveal className="mt-12 grid grid-cols-1 items-center gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div>
            <h3 className="font-display text-2xl uppercase">the hammer that started a rule</h3>
            <p className="mt-4 text-[13px] leading-7 text-ink/70">In a test swing the left hand floated beside the handle and every check still said it was fine. The rule now is that one hand carries the thing and the other one gets pulled onto it, every frame. This gag uses that same swing.</p>
          </div>
          <FramePlayer frames={swing} title="The hammer swing" speed={450} />
        </Reveal>
      </section>
    </div>
  );
}
