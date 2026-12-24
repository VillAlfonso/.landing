import { channels } from "@/data/motionFlow";

export default function Channels() {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {channels.map((c) => (
        <li key={c.href}>
          <a href={c.href} target="_blank" rel="noopener noreferrer"
            className="group flex min-h-44 flex-col justify-between rounded-lg border border-ink bg-ink p-6 text-paper transition-colors hover:bg-paper hover:text-ink">
            <span className="flex items-center justify-between text-[12px]">
              YouTube
              <svg viewBox="0 0 48 34" aria-hidden="true" className="h-8 w-auto"><path fill="currentColor" fillRule="evenodd" d="M8 0h32a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8Zm11 9v16l14-8Z" /></svg>
            </span>
            <span>
              <span className="block break-words font-display text-4xl sm:text-5xl">{c.handle}</span>
              <span className="mt-3 block text-[12px] underline underline-offset-4">open the channel ↗<span className="sr-only"> (new tab)</span></span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
