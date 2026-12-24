/**
 * Everything on /projects/motion-studio that is not in projectDetails.ts.
 * Facts come from Motion Studio's FLOW.md, its skills and its handoff notes.
 * Pictures are screenshots of the previz (public/motion-studio), never exports.
 */
const pic = (name: string) => `/motion-studio/${name}.webp`;

export type StartPath = "voice" | "script";
export type FlowStep = {
  id: string;
  title: string;
  who: string;
  body: string;
  /** where the studio waits for my OK */
  stop?: string;
  outLabel: string;
  out: string;
  image?: string;
  imageAlt?: string;
  only?: StartPath;
};

export const startPaths: { id: StartPath; label: string; hint: string }[] = [
  { id: "voice", label: "I record my voice first", hint: "I already know what I want to say" },
  { id: "script", label: "Claude drafts the script first", hint: "I only have a topic" },
];

export const flowSteps: FlowStep[] = [
  {
    id: "research", only: "script", title: "Research the topic", who: "Claude + a cheaper helper model",
    body: "I give it a topic and a channel. A small helper model gathers and saves the sources so the main one doesn't waste usage on it. Every claim gets a grade from A to D, and competing explanations are weighed against each other.",
    stop: "I read the one-page brief and pick the angle.",
    outLabel: "what comes out", out: "brief.md\nsources.json   claims graded A to D, quotes checked",
  },
  {
    id: "script", only: "script", title: "Draft the script", who: "Claude, with my scripting prompt",
    body: "Claude writes from the brief using a prompt I wrote. It maps out the sections, then writes one section at a time. If a real clip would say it better, the script marks the spot.",
    stop: "I OK each section before it writes the next one.",
    outLabel: "what comes out", out: "script.txt\n[CLIP] lines where a real clip should play",
  },
  {
    id: "record", title: "Record the narration", who: "Me",
    body: "I read it into a mic. Bad takes and long pauses are fine because the next step deals with them. For quick tests I sometimes use a generated voice that runs on my PC.",
    outLabel: "what goes in", out: "input/narration.wav\ninput/script.txt",
  },
  {
    id: "transcribe", title: "Clean it and time every word", who: "Python + Whisper on my GPU",
    body: "The studio cleans up the noise and room sound, then Whisper large-v3 gives every word a start and end time. Dead air over a second gets cut down to a natural pause. It also compares what I said with the script.",
    stop: "I check the differences before anything gets drawn.",
    outLabel: "what comes out", out: "transcript.txt\nwords.json        a time for every word\nscript-check.md   what I said vs what I wrote",
  },
  {
    id: "adapters", title: "Fetch what the video needs", who: "Channel adapters + a helper model",
    body: "Each channel turns on its own adapters. They can cut a person out of a photo, screenshot the page a claim came from, draw a real map or pull the exact seconds of a clip. A 3D story channel uses its own sets and characters instead.",
    outLabel: "example", out: "cutout   evidence   clips   map animation\nicons    motion presets     3D models",
    image: pic("maps-r05"), imageAlt: "A map scene showing the real distance between Santa Clara and Singapore",
  },
  {
    id: "compose", title: "Plan the whole video as text", who: "Claude",
    body: "Everything hangs on this step. The whole video is a text file with one line per shot. The line says where we are, what lens, who is in it and which words start it. If a shot is wrong, I change one line.",
    outLabel: "a real line from The Polite Man",
    out: "SH016 @10 | shot shopin spot=line size=fs angle=eye\nlens=35 move=static cast=\"L11:c T07:c\" cam=lock\n| state-chip \"SORRY\" count=2 hue=teal",
    image: pic("polite-sh016"), imageAlt: "The shot that line draws: a polite man bows to a robber holding a huge hammer",
  },
  {
    id: "check", title: "Check it before I look", who: "Code",
    body: "A checker goes through the plan and complains about broken timing, repeated animations, text off the edge and shots that are too short. A 3D story also gets a sweep that asks if everyone and everything in the plan is really on screen.",
    outLabel: "the checker on The Polite Man", out: "38 scenes, 80 layers, 1:03.6\nwarn  SH015: 0.60 s is very short\n0 errors, 2 warnings",
  },
  {
    id: "previz", title: "Watch it in the previz", who: "Me",
    body: "The previz is the whole video running live in the browser, before any export. I can fly around the 3D set, move the camera, pose people, recolor a section or open the code of any layer. If something bugs me, I draw a box on it and leave a note.",
    stop: "Nothing goes further until I say it's good.",
    outLabel: "what I see", out: "3D set + the film camera's view\ntimeline, layers, palette, notes, sound",
    image: "/showcase/media/motion-studio/07-shop-studio-view.png", imageAlt: "The previz showing a 3D shop set, the film camera view in the corner and the layer list",
  },
  {
    id: "changes", title: "Fix only what I pointed at", who: "Claude",
    body: "Each note knows its shot and its layer, so Claude edits that exact line and leaves the rest alone. Then it goes back through the checker and back to me. This loop runs as many times as it needs to.",
    outLabel: "the loop", out: "note  >  edit the line  >  check  >  previz",
  },
  {
    id: "export", title: "Export", who: "Only me",
    body: "Claude is not allowed to press this button. When I'm happy, I export in 2K or 4K. The frames go through FFmpeg on my GPU and the voice, music and sounds get mixed in.",
    stop: "I press Export. Nobody else does.",
    outLabel: "what comes out", out: "2560 x 1440 or 3840 x 2160, 30 fps",
  },
  {
    id: "grow", title: "Keep the good parts", who: "Claude, when I say the video is done",
    body: "New pieces made for a video move into that channel's kit, so the next one starts with more to work with. Channels never share a look, so changing one can't break another.",
    outLabel: "where it goes", out: "channels/<channel>/style/templates",
  },
];

export type Reel = {
  id: string; title: string; kind: string; facts: string; body: string;
  frames: { src: string; label: string }[];
};
const frames = (key: string, list: [string, string][]) => list.map(([id, label]) => ({ src: pic(`${key}-${id}`), label }));

export const reels: Reel[] = [
  {
    id: "zombie", title: "Zombie Crush", kind: "3D story", facts: "14:45 · 344 shots · my own voice",
    body: "The biggest one so far. A boy tries to save his crush from a zombie outbreak at school. The school is one 3D set built in code and the light follows the time of day. Still being worked on.",
    frames: frames("zombie", [["sh020", "The announcement"], ["sh026", "Everyone turns to the door"], ["sh013", "Hana by the window"], ["sh055", "Still at her desk"], ["sh067", "Hiding in the closet"], ["sh073", "Something slow outside"], ["sh099", "She lifts a hand"], ["sh110", "Staying alive in the dark"], ["sh127", "Out in the hallway"], ["sh145", "She sits down by the lockers"], ["sh172", "On the stairs"], ["sh200", "Hana, later"]]),
  },
  {
    id: "beniffer", title: "Beniffer", kind: "3D story", facts: "11:08 · 237 scenes · generated voice",
    body: "A fan what-if inspired by Tenkai Knights. A new girl sits on the climbing tower every day and says everything is boring. The whole town is code: the street, the park, the arcade and a ramen stand.",
    frames: frames("beniffer", [["sh001", "The first time he sees her"], ["sh005", "The red headband"], ["sh010", "Same tower every day"], ["sh019", "He climbs up"], ["sh069", "The arcade"], ["sh121", "He found her brick"], ["sh147", "Ramen under the bridge"], ["sh156", "Watching the sunset"], ["sh163", "\"Don't tell anyone\""]]),
  },
  {
    id: "suzu", title: "Suzu Prequel", kind: "3D story", facts: "14:52 · 316 shots · generated voice",
    body: "The night Kyu ends up as Suzu's bodyguard. One shrine on a hill, one road down and a guy who won't leave. This is the 3D original of the flat remake.",
    frames: frames("prequel", [["sh069", "The shrine at night"], ["sh055", "A delivery for Momo"], ["sh080", "Suzu and her ramen"], ["sh105", "An empty bag"], ["sh127", "He brought warm tea"], ["sh169", "Time to go"], ["sh182", "Down by bike"], ["sh211", "Through the gate"], ["sh269", "On the curb"], ["sh300", "She pulls his sleeve"]]),
  },
  {
    id: "nvidia", title: "Eleven Days Without Jensen Huang", kind: "news video", facts: "8:53 · 136 scenes · my own voice",
    body: "A news story told with kinetic type, charts and cutouts. No animation repeats in the whole video, because the checker won't allow it.",
    frames: frames("nvidia", [["a04", "The booth where it started"], ["b03", "A postcard from San Jose"], ["b09", "Built for video games"], ["b10", "Good at AI too"], ["b11", "Most of the world's AI"], ["b12", "$4 trillion"], ["b13", "The most valuable company"], ["b16", "It had Jensen"], ["g08", "The drop"], ["j07", "And back up"], ["j08", "One day"]]),
  },
  {
    id: "buffett", title: "How Warren Buffett Really Died", kind: "news video", facts: "82 scenes · real clips cut in",
    body: "This one mixes glowing 3D people with photos, documents and short clips from real interviews. The studio cuts each clip into the narration and moves everything after it.",
    frames: frames("buffett", [["a05", "Warren Buffett, 1930 to 2026"], ["a04", "Working, then stopped"], ["a09", "The crowd in Omaha"], ["a10", "The successor"], ["a12", "Five minute warning"], ["c01", "A real clip, from CNBC"], ["a21", "95 years"], ["a26", "A new CEO"], ["a34", "A walk"], ["a40", "The office"], ["a60", "Charlie Munger"]]),
  },
  {
    id: "polite", title: "The Polite Man", kind: "3D comedy", facts: "1:03 · 38 shots · generated voice",
    body: "A man walks into a robbery to return an umbrella. I made this to test fast gags, falling people and two hands on one hammer.",
    frames: frames("polite", [["sh001", "He walks to the shop"], ["sh002", "Into a robbery"], ["sh007", "The lookout leans on the door"], ["sh008", "He opens the door"], ["sh013", "He gets in line"], ["sh016", "He bows to apologise"], ["sh020", "He helps pull the hammer out"], ["sh022", "It comes out all at once"], ["sh025", "A second robber"], ["sh028", "Thanks, says the robber"], ["sh036", "It starts to rain"], ["sh037", "Somebody is missing an umbrella"]]),
  },
  {
    id: "hold", title: "Hold Your Breath", kind: "3D comedy", facts: "1:11 · 50 shots · generated voice",
    body: "Time stops for as long as you hold your breath. Good test for freezing a whole crowd halfway through a swing.",
    frames: frames("hold", [["sh001", "The whole club swings"], ["sh002", "Cheeks puffed out"], ["sh004", "Every sword stops"], ["sh005", "An inch from your face"], ["sh015", "The world stops"], ["sh019", "Hana reads terrible jokes"], ["sh029", "They swing again"], ["sh034", "A hand on your wrist"], ["sh042", "Six seconds left"], ["sh046", "Every sword comes down"], ["sh047", "The hit"], ["sh048", "The captain"]]),
  },
  {
    id: "remake", title: "Suzu What If", kind: "flat remake of a 3D story", facts: "14:52 · 316 shots",
    body: "I had a 3D night story and wanted to see it as flat cartoon people. Same story, same sets, different characters. There's a slider further down to compare them.",
    frames: frames("remake", [["sh001", "A man on the hill"], ["sh055", "Delivery at the shrine"], ["sh127", "He brought warm tea"], ["sh145", "Something is off"], ["sh163", "Swinging as hard as he can"], ["sh253", "He walks back into the dark"]]),
  },
  {
    id: "maps", title: "Maps reel", kind: "motion graphics sample", facts: "3:10 · 32 scenes",
    body: "Every map shot the map adapter can draw. The borders are real Natural Earth data, drawn live, not pictures of maps.",
    frames: frames("maps", [["r01", "The opening"], ["r02", "States light up when named"], ["r03", "One place glows"], ["r05", "A real distance"], ["r11", "A turning globe"], ["r13", "Seats by state"], ["r17", "A parliament"], ["r21", "Night look"], ["r25", "Globe at night"], ["r31-8", "An area on the water"]]),
  },
  {
    id: "icons", title: "Icons reel", kind: "motion graphics sample", facts: "42 scenes",
    body: "A sample of the icon adapter, plus generators that draw things like skylines and server rooms from a seed.",
    frames: frames("icons", [["i07", "A supply chain"], ["i11", "One icon out of a wall"], ["i31", "A generated skyline"], ["i35", "Stacks of bills"], ["i37", "A generated server room"]]),
  },
  {
    id: "recreate", title: "Recreate tests", kind: "learning from other videos", facts: "three tests · 0.9 to 7 seconds",
    body: "I take a few seconds of a video I like, rebuild the movement from code and measure it against the original. These are my rebuilds, not their footage. No shot fully matches yet. The strike is from a MikoIf video, the swing copies OneLuckyBloke's timing and the type is from a motion graphics reel.",
    frames: frames("recreate", [["s01", "A claw strike, 0.9 seconds"], ["sw01", "The hold before the swing"], ["sw02", "It goes past his face"], ["sw03", "It lands"], ["r01", "Big type"], ["r02", "A prompt typing itself"]]),
  },
];

export const comparisons = [
  {
    id: "story", label: "3D story vs flat remake", left: "3D characters", right: "flat characters",
    note: "Same story and same sets. One setting in the video's file swaps how the people are drawn.",
    pairs: ["sh001", "sh055", "sh145", "sh163", "sh253"].map((id) => ({ id, left: pic(`prequel-${id}`), right: pic(`remake-${id}`) })),
  },
  {
    id: "toon", label: "cartoon vs glow", left: "toonworld", right: "toonglow",
    note: "The same 13 scenes and camera moves with a different adapter turned on.",
    pairs: ["t02", "t04", "t05", "t07", "t10", "t13"].map((id) => ({ id, left: pic(`toon-${id}`), right: pic(`glow-${id}`) })),
  },
];

export const swing = frames("swing", [["sh015-1", "Wound up"], ["sh016-1", "He starts to bow"], ["sh016-35", "Head down"], ["sh016-9", "Still bowing"], ["sh017-1", "Here it comes"], ["sh017-3", "Over his back"], ["sh017-7", "Missed"], ["sh018-4", "Stuck in the wall"]]);

export type SkillGroup = "script" | "camera & pacing" | "characters" | "quality" | "saving usage";
export type SkillState = "works" | "helps" | "still open";
export type Skill = {
  name: string; group: SkillGroup; state: SkillState;
  /** what kept going wrong */
  bottleneck: string;
  fix: string;
  result: string;
  /** shown before "show all" is pressed */
  lead?: boolean;
  /** my own words from when I asked for it */
  quote?: string;
};
export const skillGroups: SkillGroup[] = ["script", "camera & pacing", "characters", "quality", "saving usage"];

export const skills: Skill[] = [
  { name: "topic research", group: "script", state: "works", bottleneck: "It's easy to build a script on one post that turns out to be wrong.", fix: "Sources come first. Every claim gets a grade, and a post counts as a claim until something stronger backs it up.", result: "No script starts before I've read a one-page brief." },
  { name: "script making", group: "script", state: "works", bottleneck: "Drafts read like AI wrote them.", fix: "It follows my own scripting prompt, one section at a time, with a list of banned patterns and a small tool that counts them.", result: "I catch a bad section early instead of rewriting the whole thing." },
  { name: "story creation", group: "script", state: "helps", bottleneck: "Story ideas came out safe and the dialogue made me cringe.", fix: "Build the premise and the beats first, then stop for my OK. Written giggles are banned.", result: "It stops at the premise, so I can turn it down before a script exists." },
  { name: "sense check", group: "script", state: "works", bottleneck: "Lines that looked fine on paper made no sense when you only hear them once.", fix: "Read every line as a first-time viewer. Who is \"it\"? Do we know this name yet?", result: "It runs before any voice is recorded, so fixes are cheap.", quote: "make the scripts make sense" },
  { name: "youtube clips", group: "script", state: "works", bottleneck: "Some lines only land in the person's own voice, and quotes from memory come out wrong.", fix: "Search the transcript for the quote, check the rights, then write the exact seconds into the script.", result: "The studio fetches only those seconds and cuts them into the narration." },
  { name: "pacing", group: "camera & pacing", state: "still open", bottleneck: "Videos ran for over a minute with no room to breathe.", fix: "Rules for how long a shot holds, where to cut and which lines get a breath. A script measures it on the real timing.", result: "New videos get warnings. I haven't re-timed the older long ones yet.", quote: "not too fast not too slow" },
  { name: "pauses and slides", group: "camera & pacing", state: "works", bottleneck: "The narration never stopped, so chapters ran into each other.", fix: "One line in the plan holds the voice and puts a chapter card, a place or a question there.", result: "The voice is never cut mid-word and every shot after it moves along." },
  { name: "shot direction", lead: true, group: "camera & pacing", state: "works", bottleneck: "The camera went through walls and people swapped seats between shots.", fix: "Everyone has a real position in the set for the whole section, and the camera has collision.", result: "It's built into the engine now, so a shot plan can't skip it." },
  { name: "angles", group: "camera & pacing", state: "works", bottleneck: "A character drawn from the front got filmed from the side.", fix: "Eight numbered views and a formula. The camera works out where to stand to match the drawing.", result: "It also names the view a spot needs before I make the picture.", quote: "front view = 1, like create a mathematical formula for that stuff" },
  { name: "icons and assets", group: "camera & pacing", state: "works", bottleneck: "With about 20,000 icons around, it's tempting to use one where a photo or a map would be better.", fix: "Ask what the true picture is first. A real person, document or place always beats an icon.", result: "Icons are searched by meaning and only used when they fit." },
  { name: "character pictures", group: "characters", state: "helps", bottleneck: "Cut-out characters had white halos and chewed-up hair.", fix: "Always generate on green screen, at the angle the shot needs, with the angle saved next to the picture.", result: "Cleaner cutouts, but hundreds of pictures ate too much usage. The stories moved to 3D models after that." },
  { name: "character creator", group: "characters", state: "works", bottleneck: "Side characters all looked like the same person.", fix: "Build each one in a small editor I had made, with body sliders, faces and clothes, then bake it into the story.", result: "Everyone gets at least two features nobody else has." },
  { name: "phones", group: "characters", state: "works", bottleneck: "Phones looked like flat stickers.", fix: "One real 3D phone with a live screen, and rules for when it's held, lying down or filling the shot.", result: "Every phone scene uses the same one.", quote: "make the phones look like actual phones" },
  { name: "actions", lead: true, group: "characters", state: "still open", bottleneck: "The voice said he was pushing a bike. There was no bike.", fix: "Every action in the narration has to happen on screen, with both people and the thing they touch.", result: "The checker names the shots that miss. It found 21 in Zombie Crush that I still have to fix.", quote: "it says pushing a bike at the hill yet i see no bike" },
  { name: "directing", lead: true, group: "quality", state: "helps", bottleneck: "I kept typing the same corrections for every video.", fix: "My standing rules in one place, plus a check that measures if each person and object is really in the frame.", result: "The two newest shorts pass with 0 missing. Zombie Crush went from 66 flagged shots to 43.", quote: "I want this automated" },
  { name: "reverse engineering", lead: true, group: "quality", state: "still open", bottleneck: "I liked how some videos moved but couldn't say why, and my own shots had glitches I couldn't explain.", fix: "Measure a reference, rebuild a few seconds as a private test, compare by numbers, then fix the engine instead of the shot.", result: "It found a hand floating 17 to 26 cm off a hammer. Now it stays within 2 cm. A few camera jumps are still open." },
  { name: "animating 3D", lead: true, group: "saving usage", state: "works", bottleneck: "To make someone stand up, Claude had to read the whole engine first.", fix: "A short plan file says who moves where and who holds what. A measuring script checks the hands and feet.", result: "Built to take about 6 tool calls a shot, with no engine reading.", quote: "so you wont burn as much tokens" },
  { name: "studio playbook", group: "saving usage", state: "works", bottleneck: "Every new chat had to be taught the studio again.", fix: "The rules, the flow, the commands and the lessons in one skill.", result: "A new session can start working without me explaining it." },
  { name: "rolling handoff", lead: true, group: "saving usage", state: "works", bottleneck: "Usage ran out mid-job and the next chat had no idea what was going on.", fix: "Claude can't see how much usage is left, so it updates a handoff file after every finished step.", result: "I paste one line in a new chat and it picks up from there.", quote: "create handoff just before you ran out of usage" },
];

export const helpers = [
  { name: "research scout", model: "Haiku", job: "gathers and saves sources" },
  { name: "motion prep", model: "Haiku", job: "runs the cutouts, evidence and clips" },
  { name: "motion fixer", model: "Sonnet", job: "fixes what the checker complains about" },
];

/** How a character gets made, shown with the villain of the Suzu story */
export const characterSteps = [
  { title: "Start from a flat drawing", body: "One picture, arms out, no face. That makes it easier to turn into a clean 3D model, and the face gets drawn later anyway.", image: pic("creator-drawing"), alt: "A flat drawing of Kyu with his arms out and a blank face" },
  { title: "Turn it into a body", body: "Tripo turns a picture into a 3D model and it gets a skeleton so it can move. I don't make a new model for every person. A few base bodies cover most of them.", image: pic("creator-body-1"), alt: "The character creator with a base body and every slider in the middle" },
  { title: "Push the sliders", body: "Same body, different person. Height, weight, head size, shoulders and more. This is the villain from the Suzu story, who had to be tall and heavy.", image: pic("creator-body-2"), alt: "The same body made taller and much heavier with the sliders" },
  { title: "Dress them", body: "Shirts, trousers, shoes and hair are separate pieces that stretch with the body. Colors, patterns and sleeve length are changed by code.", image: pic("creator-body-3"), alt: "The heavy character wearing a tan button shirt, trousers and boots" },
  { title: "Draw the face", body: "The face isn't modeled. It's a drawing stuck to the head, so eyes, brows and mouth can be moved and swapped. They blink and talk too.", image: pic("creator-face"), alt: "Suzu's face up close beside the sliders for eyes and the list of expressions" },
  { title: "Bake them into the story", body: "One button saves the character for the previz. From then on a shot only has to say who is there and what they're doing.", image: pic("prequel-sh169"), alt: "Kyu taking Suzu by the wrist in a finished shot" },
];

const moods = ["neutral", "laugh", "smug", "sleepy", "surprised", "shocked", "sad", "crying", "angry"];
export const faceMoods = moods;
export const faces = [
  { id: "suzu", name: "Suzu", count: 123 },
  { id: "beni", name: "Beniffer", count: 111 },
].map((c) => ({ ...c, src: (mood: string) => pic(`face-${c.id}-${mood}`) }));
