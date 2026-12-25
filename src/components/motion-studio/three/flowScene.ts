/**
 * The 3D flow on /projects/motion-studio: one small world with a stop for every step, from the script to the export.
 * It draws only while it is on screen. All words a visitor has to read are also in the HTML beside it (FlowStage).
 */
import * as THREE from "three";
import { opening, shots, words } from "@/data/benifferOpening";
import { Pace } from "./pace";
import { calm, OUTLINES, Person, shotLight, toon, type PersonId } from "./person";

export type StepId = "script" | "voice" | "words" | "compose" | "build" | "previz" | "change" | "export";
export type Light = "pm" | "golden" | "night";
export type View = "behind" | "eyes" | "front";
export type Actor = "her" | "kyu";
export type Draft = { from: string; lines: string[]; strike?: number };
type Mark = { x: number; z: number; yaw: number };
type Sample = Mark & { t: number; move: "idle" | "walk" | "run" };
type Events = { time: (t: number) => void; take: (seconds: number) => void; loop: () => void };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;
const VOICE_X = 16, WORDS_X = 32, COMPOSE_X = 48, STREET_X = 90;
const PER_SECOND = 3, PAVEMENT = 0.14, TAKE_MAX = 20;
const LOOKS: Record<Light, { sky: string; tint: string }> = {
  pm: { sky: "#cfe2ea", tint: "#fffaf0" },
  golden: { sky: "#f1bf86", tint: "#ffd9ae" },
  night: { sky: "#141a33", tint: "#6d7db8" },
};
const SHOPS: [string, string, string, number][] = [["BAKERY", "#d9b08c", "#b4553f", 3.7], ["RAMEN", "#a9b8a4", "#7c2f3a", 4.4], ["DINER", "#c9c2d6", "#3d6d7a", 3.5], ["ARCADE", "#8f9dba", "#d08a3c", 4.8]];
const VIEWS: Record<StepId, { at: THREE.Vector3; from: THREE.Vector3; wide: number }> = {
  script: { at: V(0.35, 2.05, 0), from: V(-0.7, 0.5, 7.6), wide: 1.25 },
  voice: { at: V(VOICE_X, 1.55, 0), from: V(1.2, 0.8, 7.2), wide: 1.35 },
  words: { at: V(WORDS_X, 1.7, 0), from: V(-1.1, 0.6, 7), wide: 1.35 },
  compose: { at: V(COMPOSE_X, 1.45, 0), from: V(-0.9, 1.5, 8.2), wide: 1.25 },
  build: { at: V(STREET_X, 1.5, -0.8), from: V(-3.2, 3.6, 10.5), wide: 1.3 },
  previz: { at: V(STREET_X - 0.5, 1, 0), from: V(1.9, 3.3, 8.6), wide: 1.6 },
  change: { at: V(STREET_X, 1.1, 0), from: V(-2.4, 3, 8.6), wide: 1.3 },
  export: { at: V(STREET_X, 1.1, 0), from: V(0, 1, 6), wide: 1 },
};
const START: Record<Actor, Mark> = { her: { x: -3.9, z: 0.75, yaw: Math.PI / 2 }, kyu: { x: 0.75, z: -0.45, yaw: 0 } };

const seeded = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const near = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class FlowScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly pace: Pace;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 160);
  private readonly film = new THREE.PerspectiveCamera(37, 16 / 9, 0.05, 160);
  private readonly light = shotLight();
  private readonly still = calm();
  private readonly fonts: { display: string; mono: string; hand: string };
  private readonly paper = new THREE.Color("#f6f5f0");
  private readonly ink = new THREE.Color("#17150f");
  private readonly sky = new THREE.Color("#f6f5f0");
  private readonly inkMaterials: THREE.Material[] = [];
  private readonly sheetMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  private readonly blockMaterial = new THREE.MeshBasicMaterial();
  private readonly trash: { dispose(): void }[] = [];
  private readonly look = V();
  private step: StepId = "script";
  private clock = 0;
  private last = 0;
  private frame = 0;
  private running = false;
  private lost = false;
  private jump = true;
  private around = 0;
  private lift = 0;

  // the script
  private readonly sheets: { group: THREE.Group; out: number }[] = [];
  private readonly cards: { group: THREE.Group; up: number }[] = [];
  private rejected = 0;
  private stamp!: THREE.Object3D;
  private approved = false;
  // the voice and the words
  private bars!: THREE.InstancedMesh;
  private mic = new THREE.Group();
  private box = new THREE.Group();
  private ownVoice = true;
  private readonly wordTrack = new THREE.Group();
  private needle!: THREE.Mesh;
  private readonly wordTags: { tag: THREE.Object3D; bar: THREE.Mesh; mid: number }[] = [];
  private seconds = 0;
  private listening = true;
  private told = -1;
  // the plan
  private readonly blocks: { group: THREE.Group; x: number; note: THREE.Object3D }[] = [];
  private shot = 7;
  // the street
  private readonly street = new THREE.Group();
  private readonly layers: { group: THREE.Group; up: number }[] = [];
  private readonly crowd: THREE.Group[] = [];
  private readonly town = new THREE.Group();
  private level = 0;
  private readonly glow = new THREE.MeshBasicMaterial({ color: "#4b5a66" });
  private daylight: Light = "pm";
  private readonly people: Partial<Record<Actor, Person>> = {};
  private readonly cast = new Map<PersonId, Person>();
  private readonly hits: Record<Actor, THREE.Mesh>;
  private readonly marks: Record<Actor, Mark> = { her: { ...START.her }, kyu: { ...START.kyu } };
  private readonly takes: Partial<Record<Actor, Sample[]>> = {};
  private readonly ring: THREE.Mesh;
  private readonly grab = V();
  private readonly rig = new THREE.Group();
  private frustum!: THREE.LineSegments;
  private chosen: Actor = "her";
  private playing = false;
  private playhead = 0;
  private possessed: Actor | null = null;
  private recording: Sample[] = [];
  private view: View = "behind";
  private readonly stick = { x: 0, y: 0, run: false };
  private readonly body: Mark = { x: 0, z: 0, yaw: 0 };
  private herId: PersonId = "beniffer";

  constructor(private readonly canvas: HTMLCanvasElement, drafts: Draft[], cards: { kind: string; name: string }[], private readonly on: Events) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    this.renderer.autoClear = false;
    this.pace = new Pace(this.renderer);
    this.camera.layers.enable(OUTLINES);
    const css = getComputedStyle(canvas), font = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    this.fonts = { display: font("--font-anton", "Impact, sans-serif"), mono: font("--font-plex-mono", "monospace"), hand: font("--font-caveat", "cursive") };
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog(this.sky, 16, 46);
    const grid = new THREE.GridHelper(260, 260, 0xffffff, 0xffffff);
    const gridMaterial = grid.material as THREE.LineBasicMaterial;
    gridMaterial.vertexColors = false; gridMaterial.transparent = true; gridMaterial.opacity = 0.1;
    this.inkMaterials.push(gridMaterial);
    grid.position.set(50, -0.01, 0);
    this.scene.add(grid);
    const hit = () => {
      const m = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.42, 0.42, 1.75, 8)), this.keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })));
      m.renderOrder = -1;
      return m;
    };
    this.hits = { her: hit(), kyu: hit() };
    this.ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.44, 0.52, 40)), this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false })));
    this.ring.rotation.x = -Math.PI / 2;
    this.makeScript(drafts, cards);
    this.makeVoice();
    this.makeWords();
    this.makeBlocks();
    this.makeStreet();
    this.setTheme();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onBack);
  }

  // ---------------------------------------------------------------- small helpers
  private keep<T extends { dispose(): void }>(x: T) { this.trash.push(x); return x; }
  private inked(opacity = 1) {
    const m = this.keep(new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
    this.inkMaterials.push(m);
    return m;
  }
  /** Words on a flat card. Drawn white and tinted, so a theme change needs no redraw. */
  private text(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, fixed?: string) {
    const c = document.createElement("canvas"), k = Math.min(260, 1400 / Math.max(w, h));
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext("2d")!;
    g.scale(k, k); g.fillStyle = g.strokeStyle = "#fff"; g.textBaseline = "alphabetic";
    draw(g, w, h);
    const map = this.keep(new THREE.CanvasTexture(c));
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const m = this.keep(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: fixed ?? "#ffffff" }));
    if (!fixed) this.inkMaterials.push(m);
    const mesh = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(w, h)), m);
    mesh.renderOrder = 2;
    return mesh;
  }
  private outline(g: THREE.BufferGeometry, opacity = 1) {
    const m = this.keep(new THREE.LineBasicMaterial({ transparent: opacity < 1, opacity }));
    this.inkMaterials.push(m);
    return new THREE.LineSegments(this.keep(new THREE.EdgesGeometry(g)), m);
  }
  private wrap(g: CanvasRenderingContext2D, text: string, width: number) {
    const out: string[] = [];
    let line = "";
    for (const w of text.split(" ")) {
      const next = line ? `${line} ${w}` : w;
      if (line && g.measureText(next).width > width) { out.push(line); line = w; } else line = next;
    }
    return [...out, line];
  }

  // ---------------------------------------------------------------- 1. the script
  private makeScript(drafts: Draft[], cards: { kind: string; name: string }[]) {
    const W = 2.9, H = 3.7, geometry = this.keep(new THREE.PlaneGeometry(W, H));
    drafts.forEach((d, i) => {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(geometry, this.sheetMaterial), this.outline(geometry));
      const words = this.text(W, H, (g) => {
        g.font = `0.15px ${this.fonts.mono}`; g.globalAlpha = 0.6; g.fillText(d.from, 0.24, 0.36); g.globalAlpha = 1;
        let y = 0.86;
        d.lines.forEach((l, k) => {
          g.font = `${k === 0 ? 0.34 : 0.185}px ${k === 0 ? this.fonts.display : this.fonts.mono}`;
          for (const part of this.wrap(g, l, W - 0.48)) {
            g.fillText(part, 0.24, y);
            if (d.strike === k) { g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.2, y - 0.05); g.lineTo(0.28 + g.measureText(part).width, y - 0.09); g.stroke(); }
            y += k === 0 ? 0.44 : 0.29;
          }
          y += 0.12;
        });
      });
      words.position.z = 0.012;
      group.add(words);
      this.scene.add(group);
      this.sheets.push({ group, out: 0 });
    });
    this.stamp = this.text(1.7, 0.75, (g, w, h) => {
      g.lineWidth = 0.06; g.strokeRect(0.05, 0.05, w - 0.1, h - 0.1);
      g.font = `0.46px ${this.fonts.display}`; g.textAlign = "center"; g.fillText("EXCELLENT", w / 2, 0.55);
    });
    this.stamp.rotation.z = 0.16;
    this.scene.add(this.stamp);
    cards.forEach((c, i) => {
      const group = new THREE.Group(), g0 = this.keep(new THREE.BoxGeometry(1.75, 0.72, 0.06));
      group.add(new THREE.Mesh(g0, this.blockMaterial), this.outline(g0));
      const t = this.text(1.75, 0.72, (g) => {
        g.font = `0.13px ${this.fonts.mono}`; g.globalAlpha = 0.6; g.fillText(c.kind, 0.14, 0.24); g.globalAlpha = 1;
        g.font = `0.27px ${this.fonts.display}`; g.fillText(c.name.toUpperCase(), 0.14, 0.56);
      });
      t.position.z = 0.04; group.add(t);
      group.position.set(2.75, 3.3 - i * 0.92, 0.1); group.rotation.y = -0.25;
      this.scene.add(group);
      this.cards.push({ group, up: 0 });
    });
  }

  // ---------------------------------------------------------------- 2. the voice
  private makeVoice() {
    const dark = this.inked(), grille = this.outline(this.keep(new THREE.IcosahedronGeometry(0.44, 2)));
    const head = new THREE.Mesh(this.keep(new THREE.SphereGeometry(0.4, 24, 16)), this.sheetMaterial);
    const neck = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.24, 0.17, 1.25, 20)), dark);
    const foot = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.6, 0.66, 0.09, 28)), dark);
    const pole = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8)), dark);
    head.position.y = grille.position.y = 2.35; neck.position.y = 1.5; pole.position.y = 0.5; foot.position.y = 0.05;
    this.mic.add(head, grille, neck, pole, foot);
    const cube = this.keep(new THREE.BoxGeometry(1.9, 1.3, 1));
    const label = this.text(1.9, 1.3, (g) => {
      g.font = `0.33px ${this.fonts.display}`; g.fillText("QWEN3-TTS", 0.2, 0.6);
      g.font = `0.13px ${this.fonts.mono}`; g.fillText("runs on my own GPU", 0.2, 0.9);
    });
    label.position.z = 0.51;
    this.box.add(new THREE.Mesh(cube, this.blockMaterial), this.outline(cube), label);
    this.box.position.y = 1.2;
    const holder = new THREE.Group();
    holder.position.set(VOICE_X - 2.4, 0, 0); holder.rotation.y = 0.35;
    holder.add(this.mic, this.box);
    this.bars = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.05, 1, 0.05)), dark, 64);
    this.bars.frustumCulled = false;
    this.scene.add(holder, this.bars);
  }
  private loudness(t: number) {
    // the bars follow the real word times, the height inside a word is only drawn
    const s = ((t % opening) + opening) % opening, w = words.find(([a, b]) => s >= a && s < b);
    if (!w) return 0.05;
    return 0.25 + Math.sin(((s - w[0]) / (w[1] - w[0])) * Math.PI) * (0.5 + 0.9 * seeded(Math.floor(s * 24)));
  }

  // ---------------------------------------------------------------- 3. every word on the clock
  private makeWords() {
    const dark = this.inked(), faint = this.inked(0.35), geometry = this.keep(new THREE.BoxGeometry(1, 1, 1));
    words.forEach(([a, b, w], i) => {
      const len = (b - a) * PER_SECOND, bar = new THREE.Mesh(geometry, dark);
      bar.scale.set(Math.max(0.04, len - 0.03), 0.16, 0.16); bar.position.set((a + b) / 2 * PER_SECOND, 0.95, 0);
      const h = 0.42, width = Math.max(0.4, w.length * 0.235 + 0.12);
      const tag = this.text(width, h, (g) => { g.font = `0.34px ${this.fonts.mono}`; g.textAlign = "center"; g.fillText(w, width / 2, 0.31, width - 0.04); });
      tag.position.set(bar.position.x, 1.45 + (i % 3) * 0.44, 0);
      const stem = new THREE.Mesh(geometry, faint);
      stem.scale.set(0.012, tag.position.y - 1.24, 0.012); stem.position.set(bar.position.x, (tag.position.y + 0.84) / 2, 0);
      this.wordTrack.add(bar, tag, stem);
      this.wordTags.push({ tag, bar, mid: (a + b) / 2 });
    });
    for (let s = 0; s <= opening; s += 0.1) {
      const whole = Math.round(s * 10) % 10 === 0, tick = new THREE.Mesh(geometry, whole ? dark : faint);
      tick.scale.set(0.015, whole ? 0.3 : 0.13, 0.015); tick.position.set(s * PER_SECOND, 0.6 - tick.scale.y / 2, 0);
      this.wordTrack.add(tick);
      if (whole) {
        const n = this.text(0.8, 0.22, (g) => { g.font = `0.16px ${this.fonts.mono}`; g.textAlign = "center"; g.fillText(`${Math.round(s)}.000`, 0.4, 0.16); });
        n.position.set(s * PER_SECOND, 0.14, 0); this.wordTrack.add(n);
      }
    }
    this.needle = new THREE.Mesh(geometry, dark);
    this.needle.scale.set(0.025, 2.7, 0.025); this.needle.position.set(WORDS_X, 1.6, 0.12);
    this.scene.add(this.wordTrack, this.needle);
  }

  // ---------------------------------------------------------------- 4. the plan
  /** Each block carries its own piece of the voice, the words said in it and the second it starts. */
  private makeBlocks() {
    const scale = 0.8, H = 1.75;
    shots.forEach((s, i) => {
      const end = shots[i + 1]?.at ?? opening, len = (end - s.at) * scale;
      const group = new THREE.Group(), g0 = this.keep(new THREE.BoxGeometry(len, H, 0.7));
      group.add(new THREE.Mesh(g0, this.blockMaterial), this.outline(g0));
      const front = this.text(len, H, (g, w) => {
        g.font = `0.3px ${this.fonts.display}`; g.fillText(s.id, 0.1, 0.4, w - 0.2);
        g.font = `0.1px ${this.fonts.mono}`; g.globalAlpha = 0.65; g.fillText(`${s.at.toFixed(3)}s`, 0.1, 0.57, w - 0.2); g.globalAlpha = 1;
        for (let x = 0.1; x < w - 0.1; x += 0.045) { const h = this.loudness(s.at + x / scale) * 0.24; g.fillRect(x, 0.82 - h / 2, 0.025, h); }
        g.font = `0.115px ${this.fonts.mono}`;
        const said = words.filter(([a]) => a >= s.at - 0.01 && a < end - 0.01).map((x) => x[2]).join(" ");
        this.wrap(g, said, w - 0.18).forEach((l, k) => g.fillText(l, 0.1, 1.17 + k * 0.15, w - 0.18));
      });
      front.position.z = 0.36; group.add(front);
      const note = this.text(4.4, 1.1, (g, w, h) => {
        g.textAlign = "center"; g.font = `0.36px ${this.fonts.hand}`;
        const lines = this.wrap(g, s.note, w - 0.2);
        lines.forEach((l, k) => g.fillText(l, w / 2, h - 0.12 - (lines.length - 1 - k) * 0.34));
      });
      note.position.set(0, H / 2 + 0.62, 0.36); group.add(note);
      this.scene.add(group);
      this.blocks.push({ group, x: (s.at + (end - s.at) / 2 - opening / 2) * scale, note });
    });
  }

  // ---------------------------------------------------------------- 5 to 8. the street
  private makeStreet() {
    const cube = this.keep(new THREE.BoxGeometry(1, 1, 1)), edge = this.keep(new THREE.EdgesGeometry(cube));
    const line = this.keep(new THREE.LineBasicMaterial({ color: "#191714" }));
    const paint = (c: string) => this.keep(toon({ color: c }, this.light));
    const block = (into: THREE.Object3D, c: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, lines = true) => {
      const m = new THREE.Mesh(cube, c);
      m.scale.set(w, h, d); m.position.set(x, y, z);
      if (lines) m.add(new THREE.LineSegments(edge, line));
      into.add(m);
      return m;
    };
    const layer = () => { const group = new THREE.Group(); this.street.add(group); this.layers.push({ group, up: 0 }); return group; };

    const ground = layer(), slab = paint("#d5cfc2"), road = paint("#77787c"), stripe = paint("#e9e4d6");
    block(ground, slab, 17, PAVEMENT, 4.2, 0, PAVEMENT / 2, 0);
    block(ground, road, 17, 0.04, 5.4, 0, 0.02, 4.85, false);
    for (let i = -3; i <= 3; i++) block(ground, stripe, 1.1, 0.01, 0.12, i * 2.4, 0.05, 4.6, false);
    for (let i = -8; i <= 8; i++) block(ground, road, 0.02, 0.005, 4.2, i, PAVEMENT + 0.003, 0, false);

    const shops = layer(), wood = paint("#5d4738");
    SHOPS.forEach(([name, wall, awning, h], i) => {
      const x = -6.15 + i * 4.1;
      block(shops, paint(wall), 4, h, 3, x, h / 2, -3.65);
      block(shops, this.glow, 2.1, 1.35, 0.08, x - 0.6, 1.4, -2.13);
      block(shops, wood, 0.86, 2.1, 0.09, x + 1.2, 1.05 + 0.1, -2.12);
      const a = block(shops, paint(awning), 3.7, 0.09, 1, x, 2.5, -1.72);
      a.rotation.x = 0.32;
      block(shops, paint("#f3efe4"), 2.5, 0.52, 0.09, x, 3.02, -2.1);
      const sign = this.text(2.5, 0.52, (g) => { g.font = `0.4px ${this.fonts.display}`; g.textAlign = "center"; g.fillText(name, 1.25, 0.41); }, "#191714");
      sign.position.set(x, 3.02, -2.04); shops.add(sign);
    });

    const things = layer(), iron = paint("#33383d"), leaf = paint("#6f8f5f");
    block(things, iron, 0.09, 3.3, 0.09, 1.75, 1.75, -0.75);
    block(things, iron, 0.7, 0.07, 0.07, 1.45, 3.4, -0.75);
    block(things, this.glow, 0.34, 0.2, 0.26, 1.15, 3.28, -0.75);
    for (const x of [-4.1, 4.4]) { block(things, wood, 0.7, 0.45, 0.45, x, 0.36, -1.7); block(things, leaf, 0.62, 0.6, 0.5, x, 0.85, -1.7); }
    block(things, paint("#b4553f"), 0.55, 0.95, 0.5, -1.9, 0.62, -1.75);

    const crowd = layer(), skin = paint("#f4f1ea");
    const capsule = this.keep(new THREE.CapsuleGeometry(0.21, 0.72, 4, 12)), ball = this.keep(new THREE.SphereGeometry(0.2, 18, 12));
    const cloth = ["#8b8f97", "#a89f92", "#6f7a86", "#b9b3a7"].map(paint);
    const cap = this.keep(new THREE.SphereGeometry(0.222, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), contour = this.keep(new THREE.MeshBasicMaterial({ color: "#191714", side: THREE.BackSide }));
    const hair = ["#2b2724", "#6b4a34", "#8d8578"].map(paint);
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Group(), body = new THREE.Mesh(capsule, cloth[i % 4]), head = new THREE.Mesh(ball, skin), top = new THREE.Mesh(cap, hair[i % 3]);
      body.position.y = 0.66; head.position.y = top.position.y = 1.44;
      // they walk to the left, so the hair sits back to the right
      top.rotation.z = -0.5;
      for (const [part, k] of [[body, 1.055], [head, 1.07]] as const) { const o = new THREE.Mesh(part.geometry, contour); o.position.copy(part.position); o.scale.set(k, part === body ? 1.02 : k, k); p.add(o); }
      p.add(body, head, top); crowd.add(p); this.crowd.push(p);
    }

    const actors = layer(), shade = this.keep(new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }));
    const round = this.keep(new THREE.CircleGeometry(0.34, 24));
    for (const who of ["her", "kyu"] as const) {
      const s = new THREE.Mesh(round, shade);
      s.rotation.x = -Math.PI / 2; s.position.y = -0.868;
      this.hits[who].add(s); actors.add(this.hits[who]);
    }
    actors.add(this.ring);

    const tools = layer(), casing = paint("#2b2a28");
    block(this.rig, casing, 0.3, 0.32, 0.5, 0, 0, 0.1);
    block(this.rig, casing, 0.18, 0.18, 0.2, 0, 0, -0.24);
    const points = this.keep(new THREE.BufferGeometry());
    points.setAttribute("position", new THREE.BufferAttribute(new Float32Array(48), 3));
    this.frustum = new THREE.LineSegments(points, this.keep(new THREE.LineBasicMaterial({ color: "#ffffff" })));
    this.frustum.frustumCulled = false;
    this.rig.add(this.frustum); tools.add(this.rig);
    // the rest of the block, only there when somebody stands in the street and looks round
    const town = this.town, plain = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(90, 90)), paint("#b3ada0"));
    plain.rotation.x = -Math.PI / 2; plain.position.y = -0.005; town.add(plain);
    block(town, slab, 40, PAVEMENT, 3, 0, PAVEMENT / 2, 9.1); block(town, road, 40, 0.03, 5.4, 0, 0.015, 4.85, false);
    for (const x of [-14.3, 14.3]) block(town, slab, 11.6, PAVEMENT, 4.2, x, PAVEMENT / 2, 0);
    const walls = ["#c4a58d", "#9fb0b8", "#b8a9c4", "#c9bd9a", "#a5b3a0"].map(paint);
    const house = (x: number, z: number, w: number, d: number, h: number, i: number, face: "x" | "z", sign: 1 | -1) => {
      block(town, walls[i % 5], w, h, d, x, h / 2, z);
      for (let f = 0; f < Math.floor(h / 1.7); f++) for (const o of [-0.27, 0.27]) {
        const y = 1.35 + f * 1.6;
        if (face === "z") block(town, this.glow, w * 0.28, 0.85, 0.06, x + o * w, y, z + sign * (d / 2 + 0.02)); else block(town, this.glow, 0.06, 0.85, d * 0.28, x + sign * (w / 2 + 0.02), y, z + o * d);
      }
    };
    for (let i = 0; i < 8; i++) house(-17.5 + i * 5, 12.6, 4.9, 4, 3.6 + seeded(i + 40) * 3.4, i, "z", -1);
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 2; i++) house(side * (10.6 + i * 4.6), -3.65, 4.5, 3, 3.8 + seeded(i + side + 60) * 2, i + 1, "z", 1);
      for (let i = 0; i < 3; i++) house(side * 21.5, -3 + i * 5.2, 4, 5, 4.5 + seeded(i + side * 7 + 80) * 3, i + 2, "x", side === 1 ? -1 : 1);
    }
    this.street.add(town);
    this.street.position.x = STREET_X;
    this.scene.add(this.street);
  }

  async loadPeople() {
    const [her, kyu] = await Promise.all([this.person("beniffer"), this.person("kyu")]);
    if (this.lost) return;
    this.people.kyu = kyu; this.layers[4].group.add(kyu.root);
    if (this.herId === "beniffer") this.put(her);
    void kyu.setMood("flustered");
    void her.setMood("annoyed");
    this.draw();
  }
  private async person(id: PersonId) {
    const had = this.cast.get(id);
    if (had) return had;
    const p = await Person.load(id, this.light);
    this.cast.set(id, p);
    return p;
  }
  private put(p: Person) {
    if (this.people.her) this.layers[4].group.remove(this.people.her.root);
    this.people.her = p; this.layers[4].group.add(p.root);
  }

  // ---------------------------------------------------------------- what the page can ask for
  go(step: StepId) {
    if (step === this.step) return;
    if (this.possessed) this.release();
    // a long flight is dull, so far stops start from just beside them
    const far = Math.abs(VIEWS[step].at.x - this.look.x) > 30;
    this.step = step; this.around = this.lift = 0;
    if (this.still) this.jump = true;
    else if (far) { const dx = VIEWS[step].at.x + (VIEWS[step].at.x > this.look.x ? -14 : 14) - this.look.x; this.look.x += dx; this.camera.position.x += dx; }
    if (step === "previz" || step === "change" || step === "export") this.level = 6;
    this.playing = step === "change" || step === "export" || (step === "build" && this.level >= 5);
    if (step === "words") { this.listening = !this.still; }
    this.playhead = 0;
    this.draw();
  }
  setScript(rejected: number, approved: boolean) { this.rejected = rejected; this.approved = approved; this.draw(); }
  setVoice(own: boolean) { this.ownVoice = own; this.draw(); }
  seek(t: number) { this.seconds = t; this.listening = false; this.told = -1; this.draw(); }
  listen(on: boolean) { this.listening = on; this.draw(); }
  pickShot(i: number) { this.shot = i; this.draw(); }
  build(level: number) { this.level = level; if (this.step === "build") { this.playing = level >= 5; this.playhead = 0; } this.draw(); }
  setLight(l: Light) { this.daylight = l; this.draw(); }
  setLens(mm: number) { this.film.fov = 2 * Math.atan(12 / mm) * 180 / Math.PI; this.film.updateProjectionMatrix(); this.draw(); }
  async swap(id: PersonId) {
    this.herId = id;
    const p = await this.person(id);
    if (this.herId === id && !this.lost) { this.put(p); void p.setMood({ beniffer: "annoyed", suzu: "big-smile", hana: "neutral", kyu: "neutral" }[id]); this.draw(); }
  }
  choose(a: Actor) { this.chosen = a; this.draw(); }
  turn(deg: number) { this.stay(this.chosen); this.marks[this.chosen].yaw += deg * Math.PI / 180; this.draw(); }
  play(on: boolean) { this.playing = on; this.playhead = 0; this.draw(); }
  setView(v: View) { this.view = v; this.draw(); }
  drive(x: number, y: number, run: boolean) { this.stick.x = x; this.stick.y = y; this.stick.run = run; }
  reset() {
    if (this.possessed) this.possessed = null;
    for (const a of ["her", "kyu"] as const) { this.marks[a] = { ...START[a] }; delete this.takes[a]; }
    this.playing = false; this.around = this.lift = 0; this.draw();
  }
  possess(a: Actor) {
    this.possessed = this.chosen = a; this.playing = false;
    Object.assign(this.body, this.pose(a, 0));
    this.recording = [];
    this.stick.x = this.stick.y = 0;
    this.playhead = 0;
    this.draw();
  }
  release() {
    const a = this.possessed, r = this.recording;
    this.possessed = null;
    if (!a) return;
    const moved = r.some((s) => s.move !== "idle");
    if (moved) {
      const first = Math.max(0, r.findIndex((s) => s.move !== "idle") - 6), t0 = r[first].t;
      this.takes[a] = r.slice(first).map((s) => ({ ...s, t: s.t - t0 }));
      this.marks[a] = { x: r[0].x, z: r[0].z, yaw: r[0].yaw };
      this.playing = true; this.playhead = 0;
    }
    this.on.take(moved ? this.takes[a]!.at(-1)!.t : 0);
    this.draw();
  }
  /** Who is under the pointer, for dragging. */
  pick(x: number, y: number): Actor | null {
    if (this.step !== "previz" || this.possessed || this.level < 5) return null;
    const ray = this.ray(x, y), hit = ray.intersectObjects([this.hits.her, this.hits.kyu], false)[0];
    if (!hit) return null;
    // remembered so the spot that was grabbed stays under the finger
    this.grab.set(hit.object.position.x + STREET_X - hit.point.x, hit.point.y, hit.object.position.z - hit.point.z);
    return hit.object === this.hits.her ? "her" : "kyu";
  }
  drag(a: Actor, x: number, y: number) {
    const at = this.ray(x, y).ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -this.grab.y), V());
    if (!at) return;
    this.stay(a);
    this.marks[a].x = clamp(at.x - STREET_X + this.grab.x, -7, 7); this.marks[a].z = clamp(at.z + this.grab.z, -1.3, 5.4);
    this.draw();
  }
  /** Moving or turning someone drops the take they acted out. */
  private stay(a: Actor) { delete this.takes[a]; this.playing = false; this.playhead = 0; }
  orbit(dx: number, dy: number) {
    if (this.possessed || this.step === "export") return;
    this.around = clamp(this.around - dx * 0.006, -1.3, 1.3); this.lift = clamp(this.lift + dy * 0.004, -0.25, 0.7);
    this.draw();
  }
  private ray(x: number, y: number) {
    const b = this.canvas.getBoundingClientRect(), r = new THREE.Raycaster();
    this.camera.updateMatrixWorld(); this.street.updateMatrixWorld(true);
    r.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), this.camera);
    return r;
  }

  // ---------------------------------------------------------------- who stands where, from the time alone
  private length() { return Math.max(6, ...(["her", "kyu"] as const).map((a) => this.takes[a]?.at(-1)?.t ?? 0)); }
  private pose(a: Actor, t: number): Sample {
    const m = this.marks[a], take = this.takes[a];
    if (take && t > 0) {
      const last = take.at(-1)!;
      if (t >= last.t) return { ...last, move: "idle" };
      let i = take.findIndex((s) => s.t > t); if (i < 1) i = 1;
      const p = take[i - 1], q = take[i], k = clamp((t - p.t) / Math.max(1e-4, q.t - p.t), 0, 1);
      return { t, x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, yaw: p.yaw + near(q.yaw, p.yaw) * k, move: q.move };
    }
    if (a === "her" && t > 0 && !take) {
      const x = m.x + Math.sin(m.yaw) * 1.35 * t, z = m.z + Math.cos(m.yaw) * 1.35 * t;
      const inside = { x: clamp(x, -7.6, 7.6), z: clamp(z, -1.4, 6.5) };
      return { ...m, ...inside, t, move: inside.x === x && inside.z === z ? "walk" : "idle" };
    }
    return { ...m, t, move: "idle" };
  }

  // ---------------------------------------------------------------- one frame
  setTheme() {
    const css = getComputedStyle(document.documentElement);
    this.paper.set(css.getPropertyValue("--paper").trim() || "#f6f5f0");
    this.ink.set(css.getPropertyValue("--ink").trim() || "#17150f");
    const dark = this.paper.getHSL({ h: 0, s: 0, l: 0 }).l < 0.4;
    for (const m of this.inkMaterials) (m as THREE.MeshBasicMaterial).color.copy(this.ink);
    this.sheetMaterial.color.copy(this.paper).lerp(new THREE.Color(1, 1, 1), dark ? 0.035 : 0.75);
    this.blockMaterial.color.copy(this.paper).lerp(this.ink, 0.06);
    this.draw();
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.pace.ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.jump = true; this.draw();
  }
  start() { if (this.running || this.lost) return; this.running = true; this.last = performance.now(); this.pace.restart(); this.frame = requestAnimationFrame(this.tick); }
  stop() { this.running = false; cancelAnimationFrame(this.frame); }
  private readonly onLost = (e: Event) => { e.preventDefault(); this.stop(); };
  private readonly onBack = () => this.start();
  private readonly tick = (now: number) => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.tick);
    if (!this.pace.ready(now)) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.render(dt);
  };
  /** One frame outside the loop, for when it is paused. */
  private draw() { if (!this.running && !this.lost && this.canvas.clientWidth) this.render(0.016); }

  private render(dt: number) {
    const live = !this.still || this.playing || !!this.possessed;
    if (live) this.clock += dt;
    const ease = (from: number, to: number, speed = 5) => (this.still ? to : damp(from, to, speed, dt));
    this.drawScript(ease); this.drawVoice(ease); this.drawWords(dt, ease); this.drawBlocks(ease); this.drawStreet(dt, ease);
    this.moveCamera(dt);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const film = this.step === "export", inset = !film && !this.possessed && this.level >= 6 && (this.step === "previz" || this.step === "change" || this.step === "build");
    const r = this.renderer;
    r.setScissorTest(false); r.setViewport(0, 0, w, h); r.clear();
    if (film) {
      this.rig.visible = this.ring.visible = false;
      this.film.layers.enable(OUTLINES);
      const fh = Math.min(h, w * 9 / 16), fw = fh * 16 / 9;
      r.setClearColor(0x000000); r.clear();
      r.setViewport((w - fw) / 2, (h - fh) / 2, fw, fh); r.setScissor((w - fw) / 2, (h - fh) / 2, fw, fh); r.setScissorTest(true);
      r.render(this.scene, this.film);
      r.setScissorTest(false);
      return;
    }
    r.render(this.scene, this.camera);
    if (inset) {
      const iw = Math.max(132, Math.min(280, w * 0.3)), ih = iw * 9 / 16, x = w - iw - 12, y = h - ih - 12;
      this.rig.visible = this.ring.visible = false;
      // too small there for the ink line to show, and it doubles what a character costs
      this.film.layers.disable(OUTLINES);
      r.setScissorTest(true);
      r.setScissor(x - 2, y - 2, iw + 4, ih + 4); r.setViewport(x - 2, y - 2, iw + 4, ih + 4); r.setClearColor(0xffffff); r.clear();
      r.setScissor(x, y, iw, ih); r.setViewport(x, y, iw, ih);
      r.render(this.scene, this.film);
      r.setScissorTest(false);
    }
  }

  private drawScript(ease: (a: number, b: number, s?: number) => number) {
    const n = this.sheets.length;
    this.sheets.forEach((s, i) => {
      s.out = ease(s.out, i < this.rejected ? 1 : 0, 4);
      const k = s.out, wait = Math.max(0, i - this.rejected), side = seeded(i + 3) - 0.5;
      s.group.position.set(-k * (2.55 + side * 0.7), 2.1 * (1 - k) + k * (0.05 + i * 0.03) + Math.sin(k * Math.PI) * 0.9, -wait * 0.12 + k * (0.5 + side));
      s.group.position.x += wait * 0.1; s.group.position.y += wait * 0.05;
      s.group.rotation.set(-k * Math.PI / 2, 0, k * side * 1.4, "XYZ");
      s.group.visible = i <= this.rejected + 2 && (i < n);
      const sc = 1 - k * 0.45; s.group.scale.setScalar(sc);
    });
    this.cards.forEach((c, i) => {
      c.up = ease(c.up, i < this.rejected ? 1 : 0, 5);
      c.group.visible = c.up > 0.02; c.group.scale.setScalar(Math.max(0.01, c.up));
    });
    this.stamp.visible = this.approved;
    this.stamp.position.set(0.55, 0.85, 0.1);
  }
  private drawVoice(ease: (a: number, b: number, s?: number) => number) {
    const m = ease(this.mic.scale.x, this.ownVoice ? 1 : 0.001, 8), b = ease(this.box.scale.x, this.ownVoice ? 0.001 : 1, 8);
    this.mic.scale.setScalar(m); this.mic.visible = m > 0.02;
    this.box.scale.setScalar(b); this.box.visible = b > 0.02;
    this.bars.visible = this.step === "voice";
    if (!this.bars.visible) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < 64; i++) {
      o.position.set(VOICE_X - 0.9 + i * 0.075, 1.55, 0);
      o.scale.set(1, this.loudness(this.clock - i * 0.035 + 1), 1);
      o.updateMatrix(); this.bars.setMatrixAt(i, o.matrix);
    }
    this.bars.instanceMatrix.needsUpdate = true;
  }
  private drawWords(dt: number, ease: (a: number, b: number, s?: number) => number) {
    // the track is long enough to run into the other steps, so it only exists in its own
    this.wordTrack.visible = this.needle.visible = this.step === "words";
    if (this.step !== "words") return;
    if (this.listening) this.seconds = (this.seconds + dt * 0.55) % opening;
    const x = WORDS_X - this.seconds * PER_SECOND;
    this.wordTrack.position.x = Math.abs(x - this.wordTrack.position.x) > 8 ? x : ease(this.wordTrack.position.x, x, 16);
    words.forEach(([a, b], i) => {
      const w = this.wordTags[i], on = this.seconds >= a && this.seconds < b;
      const far = Math.abs(w.mid - this.seconds) > 3.4;
      w.tag.visible = w.bar.visible = !far;
      if (far) return;
      const s = ease(w.tag.scale.x, on ? 1.45 : 0.9, 14);
      w.tag.scale.setScalar(s); w.tag.position.z = on ? 0.3 : 0; w.bar.scale.y = ease(w.bar.scale.y, on ? 0.42 : 0.16, 14);
    });
    if (Math.abs(this.told - this.seconds) > 0.04) { this.told = this.seconds; this.on.time(this.seconds); }
  }
  private drawBlocks(ease: (a: number, b: number, s?: number) => number) {
    const here = this.step === "compose", mid = (this.blocks.length - 1) / 2;
    this.blocks.forEach((b, i) => {
      const on = here && i === this.shot;
      b.group.position.x = COMPOSE_X + ease(b.group.position.x - COMPOSE_X, b.x + (here ? (i - mid) * 0.13 : 0), 3);
      b.group.position.y = ease(b.group.position.y, on ? 1.45 : 1, 7);
      b.group.position.z = ease(b.group.position.z, on ? 0.7 : 0, 7);
      b.note.visible = on;
      // the note stays inside the picture when its block is at an end
      b.note.position.x = clamp(-(b.group.position.x - COMPOSE_X) * 0.08, -0.6, 0.6);
    });
  }
  private drawStreet(dt: number, ease: (a: number, b: number, s?: number) => number) {
    const outside = this.step === "build" || this.step === "previz" || this.step === "change" || this.step === "export";
    const look = LOOKS[this.daylight], out = outside && this.level >= 1;
    this.sky.lerp(out ? new THREE.Color(look.sky) : this.paper, this.still || this.jump ? 1 : 1 - Math.exp(-5 * dt));
    (this.scene.fog as THREE.Fog).color.copy(this.sky);
    this.light.value.lerp(new THREE.Color(look.tint), this.still ? 1 : 1 - Math.exp(-5 * dt));
    this.glow.color.set(this.daylight === "night" ? "#ffd98a" : this.daylight === "golden" ? "#8d6b52" : "#5b7482");
    this.street.visible = outside;
    if (!outside) return;
    this.town.visible = !!this.possessed;
    this.layers.forEach((l, i) => {
      l.up = ease(l.up, this.level > i ? 1 : 0, 6);
      l.group.visible = l.up > 0.01;
      const k = l.up;
      if (i === 0) l.group.scale.set(k, 1, k);
      else if (i === 1) { l.group.position.y = -(1 - k) * 5; }
      else l.group.position.y = (1 - k) * 4;
    });
    this.crowd.forEach((p, i) => {
      // most of them pass behind, so they do not cover the two who matter
      const lane = i === 3 ? 1.85 : i % 2 ? -1.05 : -1.4, speed = 0.75 + seeded(i) * 0.35;
      const x = 8 - ((this.clock * speed + i * 1.8 + seeded(i + 9)) % 16);
      p.position.set(x, PAVEMENT + Math.abs(Math.sin(this.clock * 6 * speed + i)) * 0.035, lane);
      p.rotation.z = Math.sin(this.clock * 6 * speed + i) * 0.045;
      p.scale.setScalar(0.92 + seeded(i + 4) * 0.16);
    });
    if (this.possessed) this.act(dt);
    else if (this.playing) {
      this.playhead += dt;
      if (this.playhead > this.length()) { this.playhead = 0; this.on.loop(); }
    }
    const t = this.playing ? Math.max(0.001, this.playhead) : 0;
    const at = {} as Record<Actor, Sample>;
    for (const a of ["her", "kyu"] as const) {
      const s = this.possessed === a ? { ...this.body, t: 0, move: this.recording.at(-1)?.move ?? "idle" as const } : this.pose(a, this.possessed ? 0 : t);
      at[a] = s;
      this.hits[a].position.set(s.x, PAVEMENT + 0.875, s.z);
      if (s.z > 2.1) this.hits[a].position.y -= PAVEMENT - 0.05;
      const p = this.people[a];
      if (!p) continue;
      p.root.visible = !(this.possessed === a && this.view === "eyes");
      p.root.position.set(s.x, this.hits[a].position.y - 0.875, s.z); p.root.rotation.y = s.yaw;
      p.setMove(s.move, this.clock);
    }
    // he watches her go by
    const { her, kyu } = this.people;
    if (kyu) kyu.headTurn = this.possessed === "kyu" ? 0 : clamp(near(Math.atan2(at.her.x - at.kyu.x, at.her.z - at.kyu.z), at.kyu.yaw) * 180 / Math.PI, -65, 65);
    her?.update(this.clock); kyu?.update(this.clock);
    this.ring.visible = this.step === "previz" && !this.possessed && !this.playing && !!her;
    const c = this.hits[this.chosen].position;
    this.ring.position.set(c.x, c.y - 0.862, c.z);
    this.aimFilm(at, dt);
  }
  /** Walking someone around with the keys or the stick, and writing it down. */
  private act(dt: number) {
    const b = this.body, { x, y, run } = this.stick, speed = y > 0 ? (run ? 3.1 : 1.45) : 0.9;
    b.yaw -= x * 2.5 * dt;
    b.x = clamp(b.x + Math.sin(b.yaw) * y * speed * dt, -7.6, 7.6); b.z = clamp(b.z + Math.cos(b.yaw) * y * speed * dt, -1.4, 6.6);
    // nobody walks through the lamppost
    const lx = b.x - 1.75, lz = b.z + 0.75, d = Math.hypot(lx, lz);
    if (d < 0.36) { b.x += (lx / (d || 1)) * (0.36 - d); b.z += (lz / (d || 1)) * (0.36 - d); }
    this.playhead += dt;
    const move = Math.abs(y) > 0.12 ? (run && y > 0 ? "run" : "walk") : "idle";
    this.recording.push({ t: this.playhead, x: b.x, z: b.z, yaw: b.yaw, move });
    this.on.take(-this.playhead);
    if (this.playhead > TAKE_MAX) this.release();
  }
  private readonly aim = V(0, 1.2, 0);
  private aimFilm(at: Record<Actor, Sample>, dt: number) {
    const lead = at[this.takes.kyu && !this.takes.her ? "kyu" : "her"];
    const want = V(clamp((lead.x + at.kyu.x) / 2, -4.5, 4.5), 1.15, (lead.z + at.kyu.z) / 2);
    this.aim.lerp(want, this.still || !this.playing ? 1 : 1 - Math.exp(-4 * dt));
    this.film.position.set(STREET_X - 0.6, 1.5, 6.1);
    this.film.lookAt(STREET_X + this.aim.x, this.aim.y, this.aim.z);
    this.rig.visible = !this.possessed;
    this.rig.position.set(-0.6, 1.5 - this.layers[5].group.position.y, 6.1); this.rig.quaternion.copy(this.film.quaternion);
    const d = 2.4, h = Math.tan(this.film.fov * Math.PI / 360) * d, w = h * 16 / 9, p = this.frustum.geometry.attributes.position as THREE.BufferAttribute;
    const c = [[-w, -h], [w, -h], [w, h], [-w, h]];
    c.forEach(([x, y], i) => { const [nx, ny] = c[(i + 1) % 4]; p.setXYZ(i * 4, 0, 0, -0.3); p.setXYZ(i * 4 + 1, x, y, -d); p.setXYZ(i * 4 + 2, x, y, -d); p.setXYZ(i * 4 + 3, nx, ny, -d); });
    p.needsUpdate = true;
  }
  private moveCamera(dt: number) {
    const cam = this.camera, at = V(), from = V();
    if (this.possessed) {
      const b = this.body, f = V(Math.sin(b.yaw), 0, Math.cos(b.yaw)), eye = V(STREET_X + b.x, 1.5, b.z);
      if (this.view === "eyes") { from.copy(eye).addScaledVector(f, 0.1); at.copy(eye).addScaledVector(f, 4); at.y -= 0.35; }
      else {
        const s = this.view === "behind" ? -1 : 1;
        from.copy(eye).addScaledVector(f, s * 2.7); from.y = 2.15; at.copy(eye).addScaledVector(f, s * -0.8); at.y = 1.15;
        from.z = Math.max(from.z, -1.75);
      }
    } else {
      const v = VIEWS[this.step], k = Math.max(1, v.wide / cam.aspect);
      at.copy(v.at); from.copy(v.from).multiplyScalar(k);
      if (this.step === "compose") at.x += this.blocks[this.shot].x * 0.92;
      if (this.around || this.lift) {
        const s = new THREE.Spherical().setFromVector3(from);
        s.theta += this.around; s.phi = clamp(s.phi - this.lift, 0.5, 1.5); from.setFromSpherical(s);
      }
      if (!this.still) from.x += Math.sin(this.clock * 0.25) * 0.18;
      from.add(at);
    }
    const speed = this.possessed ? (this.view === "eyes" ? 30 : 9) : 3.4, k = this.still || this.jump ? 1 : 1 - Math.exp(-speed * dt);
    cam.position.lerp(from, k); this.look.lerp(at, k); cam.lookAt(this.look);
    this.jump = false;
  }

  dispose() {
    this.stop(); this.lost = true;
    this.canvas.removeEventListener("webglcontextlost", this.onLost); this.canvas.removeEventListener("webglcontextrestored", this.onBack);
    for (const t of this.trash) t.dispose();
    this.sheetMaterial.dispose(); this.blockMaterial.dispose(); this.glow.dispose();
    this.renderer.dispose();
  }
}
