# Portfolio project handoff

Last updated: November 7, 2026. This is a project summary, not a verbatim chat export.

## Project and deployment

- Owner: Quert Alfonso M. Villafuerte, GitHub `VillAlfonso`.
- Checkout: `C:\.landing`; GitHub: https://github.com/VillAlfonso/.landing
- Production: https://www.quert.site (quert.site redirects here).
- Vercel project: `quert`, account/team `villalfonsos-projects`.
- Pushes to `master` trigger production deployment. Build with `npm run build` first; verify Vercel status and public pages after pushing.
- Existing Git author: `VillAlfonso <quertgamer@gmail.com>`.
- Git credentials are managed by the local credential manager. Never copy authentication tokens into this file or a chat.

## User decisions

- Keep the monochrome notebook design, grid background, Anton / IBM Plex Mono / Caveat fonts, light/dark themes, and responsive layouts.
- Motion Studio is the homepage's featured project (since December 22, 2026). Revelator and AAAFlow are pinned below it.
- All project cards open `/projects/<slug>` inside the site, not GitHub directly.
- Each subpage has a GitHub button, back links, overview, features, workflow, and implementation/scope notes.
- All eleven portfolio repositories are public, including ark, showcase-kit, Capture, and Reanimen (the user explicitly requested those visibility changes).
- Add actual screenshots and demos using the user's showcase-kit. Do not fabricate product screenshots or metrics. Label empty/demo states honestly.
- Use permanent redactions on public certificate PDFs, never CSS blur over original files. Keep originals, verification codes, passwords, signatures, and identity photos out of Git.

## Content facts

- Fourth-year BSIT, Web and Mobile Application Development, LSPU San Pablo; expected graduation 2027.
- Based in San Pablo City, Laguna; seeking a software engineering job or remote AI work (the site no longer mentions an internship), open to onsite work outside Laguna.
- Computer Systems Servicing NC II: issued October 31, 2026; valid through October 30, 2031.
- 15th IT Skills Olympics: University of Makati, November 4, 2026; school representative in Python Programming, participation (not a claimed placement).
- IT Specialist — Cloud Computing, Certiport/Pearson: May 21, 2026; certificate states five-year expiry.
- IT Specialist — Java, Certiport/Pearson: November 8, 2026; certificate states five-year expiry.
- LoRA experience is described as hands-on experimentation creating adapters for local LLMs, not expert credentials.

## Source map

- `src/data/projects.ts`: list, technologies, repository links, featured flag.
- `src/data/projectDetails.ts`: project-specific narrative and scope.
- `src/data/profile.ts` and `credentials.ts`: personal profile and credentials.
- `src/app/projects/[slug]/page.tsx`: static detail routes.
- `src/components/ProjectGallery.tsx`: gallery, native dialog enlargement, videos.
- `src/components/ProjectRow.tsx`: internal project link and preview thumbnail.
- `src/components/FeaturedProject.tsx`: AAAFlow banner.
- `public/certificates/`: flattened, permanently redacted public PDFs and previews.

## Showcase-kit workflow

- Upstream cloned to `C:\.showcase-kit` from https://github.com/VillAlfonso/showcase-kit.
- `scripts/showcase-kit/`: vendored build/probe scripts, schema, notebook template, and provenance README.
- `showcase/<slug>/showcase.json`: schema-valid entries, captions, links, sections, and media references.
- New source captures are in `showcase/<slug>/media/`; existing AAAFlow assets are referenced from `public/showcase/media/aaaflow/` to avoid duplicating its videos.
- Run `python scripts/build_showcases.py` after changing entries or captures. It builds the 13-project showcase and `src/data/showcaseMedia.json`, which the Next.js gallery and thumbnails consume.
- Generated HTML, manifest, and public media are committed. Vercel only needs the usual Next.js build; Python is not required on Vercel.
- Preserve `/showcase/index.html#/p/<slug>` compatibility and its back links to `/projects/<slug>`.

## Capture provenance and limits

- Existing AAAFlow screenshots/clips came from the original showcase.
- Ark, Prosody, Data Gatherer, frame extractor, YTauto, Reanimen, and Revelator frontend were run locally for captures.
- Frame viewer uses frames extracted from the sample video already in the public repository.
- Revelator shows unauthenticated screens only; no real account/document data.
- Capture shows a real offline pure-core demonstration, styled as terminal output; no hooks or provider requests were activated.
- YTauto's screenshot shows its planning interface before generation, not fabricated trend results.
- Reanimen uses its bundled sample script; the screenshot does not demonstrate completed narration/rendering.
- Showcase-kit screenshot is actual build output; portfolio screenshots show the previous live version.

## Verification and continuation

- Run `npm run build` and `git diff --check`.
- Check desktop and 390px mobile in both themes, screenshot layout, image enlargement and Escape/focus behavior, videos, GitHub/back links, and all 13 generated showcase routes.
- `.playwright-mcp/` is ignored and contains temporary clones, local environments, probes, screenshots, and review scripts. Do not commit that directory.
- A new account should open this checkout (or clone the GitHub repository), read this file and `AGENTS.md`, inspect `git status` / recent commits, and verify the live deployment before continuing.
- This handoff is not a transfer of the original conversation or hidden model state. Keep any full chat export privately, outside the public repository.


## Playable games (November 7, 2026)

- Both games have distinct homepage cards, Projects rows, project detail pages,
  real screenshot galleries, full showcase-kit entries, GitHub links, and
  opt-in embedded play surfaces. AAAFlow remains the featured project.
- `quantumnquandary` is the user's required portfolio spelling. Original source
  is `VillAlfonso/Final-Project-ITEC-102` (2023). The C# ASCII art and team credits
  are preserved; single-player and local two-player modes work in JavaScript.
- `discrete-math-instincts` comes from `C:/asds`, which the user confirmed is
  its codebase (2024 file dates). Preserve the requested title Discrete Math
  Instincts, original Designer layout and heart assets. The browser port repairs
  answer evaluation, streak repetition, timer resets, and Advanced milestones.
- `public/games/README.md` documents provenance and adaptation details.
- Browser ports live under `public/games/`, with testable pure rule modules.
  No native binaries, user high scores, private credential files, or original
  source-tree build outputs were added to the public site.
- New game source buttons link to the public browser editions in `.landing`.
  The original private console repository was not changed to public in this step.
- `src/components/GameProjects.tsx`, `PlayableGame.tsx`, and `Toolbox.tsx` supply
  homepage cards, inline play, and a shared technology list on Projects and
  Credentials. Project technologies include C#, .NET Framework, Windows Forms,
  console applications, ASCII animation, HTML/CSS, and JavaScript.
- Validation: production build, five rule tests (all 36 combat pairs and truth
  tables), browser scoring/lives/unlocks/pause/replay/combat checks, and both game
  project pages plus home/toolbox in desktop/mobile and light/dark themes.

## Alafuenca Hotel (November 14, 2026)

- Repository transfer verified: `VillAlfonso/Alafuenca`; the old URL redirects.
- Added `/projects/alafuenca`, a Projects row with a real homepage thumbnail,
  and a full showcase-kit entry with three expandable original-interface captures.
- This is a PHP/MySQL demo hotel with Stripe integration. Capture ran only the
  public homepage locally; database, OAuth, email, and payments were not exercised.
- Added official PHP, MySQL, Stripe, and Bootstrap icons; both toolboxes now have
  54 technologies. AAAFlow remains the featured project.
- Build and four desktop/mobile/light/dark combinations passed, including image
  enlargement, Escape dismissal, source/back links, and icon coverage.
- There are now 14 project routes and showcase entries.

## Motion Studio (December 22, 2026)

- Motion Studio replaces AAAFlow as the featured project. AAAFlow keeps its page.
- `pinned: true` in `projects.ts` fills the homepage row under the featured card (`PinnedProjects.tsx`).
- The featured card reads its image from `projectDetails.ts`, so changing `featured` is enough.
- The repo `VillAlfonso/motion-studio` is private, so there is no source button. If it goes public, set `href` and remove `privateSource`.
- Screenshots are the real preview app (UI version 15) running Maps reel and Zombie Crush. Nothing was exported.

## Motion Studio page (December 24, 2026)

- `/projects/motion-studio` has its own sections: channels, the 3D flow, characters, videos, how a character gets made, style slider, skills. Text and picture lists are in `src/data/motionStudio.ts` and `src/data/motionFlow.ts`, components in `src/components/motion-studio/`. Other projects keep the shared layout.
- quert asked for two highlights at the top: the two YouTube links first (this page only, not the homepage or contact page), then the 3D flow. Nothing on the page says the channels' videos came from Motion Studio.
- The flow (`FlowStage.tsx`, `three/flowScene.ts`) is three.js, loaded only when it gets close to the screen and paused when it leaves. Its words, times and shot lines are the real opening of Beniffer (`src/data/benifferOpening.ts`). There is no audio on purpose.
- `public/motion-studio/people/` has web copies of the baked Beniffer, Suzu, Hana and Kyu models (GLB with meshopt and webp, about 20,000 triangles each) and ten drawn faces each. Moves are computed in `three/person.ts`. Without WebGL both 3D sections fall back to pictures.
- The recreate tests were on the page for a few hours and came off because quert asked. Do not add them back.
- Pictures in `public/motion-studio/` are screenshots of the previz (UI version 33). Nothing was exported.
- Beniffer, 3D Suzu and the Nvidia and Buffett videos were left out at first and added the same day because quert asked for them.
- The character section uses screenshots of the character creator (`creator-*` and `face-*` in `public/motion-studio/`).
