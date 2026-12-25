/** The words for the 3D flow and the character viewer on /projects/motion-studio. The order is quert's own description. */
import type { Draft, Light, StepId } from "@/components/motion-studio/three/flowScene";
import type { Move, PersonId } from "@/components/motion-studio/three/person";

export const channels = [
  { handle: "@Kyuuwei", href: "https://www.youtube.com/@Kyuuwei" },
  { handle: "@Kyuweiii", href: "https://www.youtube.com/@Kyuweiii" },
];

export const flow: { id: StepId; short: string; title: string; who: string; /** its colour, light enough for black text in both themes */ color: string; body: string }[] = [
  { id: "script", short: "script", title: "Fight over the script", who: "Claude writes, I judge", color: "#f4c95d",
    body: "Claude writes a script knowing what the studio can and can't draw, plus the scripting skills we've built up. If it isn't good enough I send it back, say what's wrong, and that turns into a skill so it doesn't happen again. It goes round until I think it's excellent." },
  { id: "voice", short: "voice", title: "Give it a voice", who: "Me, or Qwen3-TTS", color: "#f59e6c",
    body: "I read the script out loud and record it. If I don't feel like recording, Qwen3-TTS reads it on my PC instead. Beniffer uses the generated one." },
  { id: "words", short: "timing", title: "Time every word", who: "Whisper on my GPU", color: "#f28b94",
    body: "Whisper listens to the whole thing and writes down when each word starts and ends, in milliseconds. Everything on screen hangs on these numbers later. These are the real ones from the opening of Beniffer." },
  { id: "compose", short: "composer", title: "Chop it into shots", who: "The composer", color: "#f29ac7",
    body: "The composer cuts the transcript, the voice and the times into blocks called SH. Then it directs each one: where we are, the lens, the light, who is there and what they do. One line per shot. Pick a block to read its real line." },
  { id: "build", short: "build", title: "Build what it says", who: "Claude + three.js", color: "#b9a3f0",
    body: "Claude follows the composer's lines and builds the scene in code. For a story the background goes first, then the people and what they do. This street is a small copy I had made for this page. Beniffer and Kyu are the actual models." },
  { id: "previz", short: "previz", title: "Step into the previz", who: "Me", color: "#8fb8f5",
    body: "I go through it shot by shot and move people around like in Blender. If I don't like how someone walks, I possess them like in Minecraft and walk it myself. Try it. Drag someone, or possess them and act out the shot." },
  { id: "change", short: "changes", title: "Change what's off", who: "Me, or Claude", color: "#74cfc4",
    body: "Some things I change myself in the previz. For the rest I leave a note on the shot and Claude edits that one line. The scene follows the line, so nothing else moves." },
  { id: "export", short: "export", title: "Export it", who: "Only me", color: "#9ad582",
    body: "When I'm happy with it I export, up to 4K. Claude isn't allowed to press this one. The frames go through my GPU and the voice and sounds get mixed in." },
];

/** Things I really sent back, from three different scripts. */
export const drafts: (Draft & { said?: string; became?: { kind: string; name: string; does: string } })[] = [
  { from: "a line from an early Beniffer", lines: ["Beniffer", "Which for her was basically a poem."], strike: 1,
    said: "these scripts are so like doesnt make sense", became: { kind: "new skill", name: "sense check", does: "Claude now reads every line like someone hearing it once." } },
  { from: "a laugh from an early Suzu", lines: ["Suzu", "\"hihihi\""], strike: 1,
    said: "never make her say hihihi again", became: { kind: "new skill", name: "story creation", does: "The story gets planned first, and written giggles are banned." } },
  { from: "a coding video, first draft", lines: ["The observer pattern", "SOLID, composition root, Java and Node facts"], strike: 1,
    said: "even I cant understand this script", became: { kind: "new rule", name: "start from zero", does: "Say what the thing is for before explaining how it works." } },
  { from: "Beniffer, the one I kept", lines: ["Beniffer", "The first time I saw her, she was walking down Canal Street on a Tuesday, against the crowd, like the whole town was a river and she'd decided not to get wet."] },
];

export const buildSteps = ["the ground", "the shops", "the street stuff", "the crowd", "Beniffer and Kyu", "the camera"];
export const lights: { id: Light; label: string; ask: string }[] = [
  { id: "pm", label: "afternoon", ask: "put it back in the afternoon" }, { id: "golden", label: "golden", ask: "make it golden hour" }, { id: "night", label: "night", ask: "make it night" },
];
export const lenses = [24, 35, 50];

export type PersonCard = { id: PersonId; name: string; from: string; body: string; mood: string; move: Move };
export const people: PersonCard[] = [
  { id: "hana", name: "Hana", from: "Zombie Crush, Hold Your Breath", mood: "neutral", move: "wind", body: "The crush in Zombie Crush. After two years in the same class, their longest conversation was her telling Kyu to move because he was blocking the vending machine. This is her in the hoodie, with the helicopter wind from the roof scene in her hair." },
  { id: "beniffer", name: "Beniffer", from: "the video with her name on it", mood: "smug", move: "hips", body: "The new girl in town. She sits on the climbing tower, calls everything boring and notices way more than she lets on. A fan character inspired by Tenkai Knights." },
  { id: "suzu", name: "Suzu", from: "Suzu Prequel, Suzu What If", mood: "big-smile", move: "wave", body: "The youngest girl in an idol group. She orders ramen to an empty shrine at night, and the delivery guy ends up as her bodyguard." },
  { id: "kyu", name: "Kyu", from: "every story here", mood: "neutral", move: "idle", body: "The guy telling the stories. No nose, barely an expression, always in trouble." },
];
export const moods: [string, string][] = [["neutral", "neutral"], ["big-smile", "happy"], ["laugh", "laughing"], ["wink", "wink"], ["smug", "smug"], ["flustered", "flustered"], ["surprised", "surprised"], ["annoyed", "annoyed"], ["teary", "teary"], ["furious", "furious"]];
export const moves: [Move, string][] = [["idle", "stand"], ["wave", "wave"], ["hips", "hands on hips"], ["cross", "arms crossed"], ["look", "look around"], ["twirl", "twirl"], ["walk", "walk"], ["run", "run"], ["wind", "in the wind"]];
