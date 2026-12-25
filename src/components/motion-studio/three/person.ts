/**
 * Motion Studio's characters on the website: the baked creator looks as small GLBs, with the studio's toon light,
 * ink line, drawn faces and moves (ported from the character creator).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

export type PersonId = "beniffer" | "suzu" | "hana" | "kyu";
export type Move = "idle" | "walk" | "run" | "look" | "twirl" | "wave" | "hips" | "cross" | "wind";

const BASE = "/motion-studio/people/";
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const RAD = Math.PI / 180;

/** The shot's light, shared by every toon material of one scene. */
export type ShotLight = { value: THREE.Color };
export const shotLight = (): ShotLight => ({ value: new THREE.Color(1, 1, 1) });

/**
 * Two flat tones with a hard edge, from a light over the camera's left shoulder. A drawn face fades where it turns
 * away, so the ink line of the head under it still shows.
 */
export function toon(params: THREE.MeshToonMaterialParameters, light: ShotLight, drawnFace = false) {
  const m = new THREE.MeshToonMaterial(params);
  m.onBeforeCompile = (s) => {
    s.uniforms.shotLight = light;
    s.fragmentShader = "uniform vec3 shotLight;\n" + s.fragmentShader.replace("#include <opaque_fragment>",
      `float lit = smoothstep(-0.05, 0.03, dot(normalize(normal), normalize(vec3(-0.45, 0.55, 0.7))));
       outgoingLight = diffuseColor.rgb * mix(0.56, 1.0, lit) * shotLight;
       ${drawnFace ? "diffuseColor.a *= smoothstep(0.2, 0.48, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))));" : ""}
       #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "studioToon" + drawnFace;
  return m;
}

function ink(width: number) {
  const m = new THREE.MeshBasicMaterial({ color: 0x0b0b0b, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${width.toFixed(5)};`);
  };
  m.customProgramCacheKey = () => "studioInk" + width;
  return m;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const models = new Map<PersonId, Promise<THREE.Group>>();
function model(id: PersonId) {
  let p = models.get(id);
  if (!p) {
    p = loader.loadAsync(`${BASE}${id}.glb`).then((g) => g.scene);
    p.catch(() => models.delete(id));
    models.set(id, p);
  }
  return p;
}

/** The layer the ink lines are on, so a small view can leave them out. */
export const OUTLINES = 1;

const textures = new THREE.TextureLoader();
const faces = new Map<string, Promise<THREE.Texture>>();
function face(id: PersonId, name: string) {
  const key = `${id}-${name}`;
  let p = faces.get(key);
  if (!p) {
    p = textures.loadAsync(`${BASE}faces/${key}.webp`).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;
      return t;
    });
    p.catch(() => faces.delete(key));
    faces.set(key, p);
  }
  return p;
}

type Rest = { q: THREE.Quaternion; p: THREE.Vector3; w: THREE.Quaternion };

export class Person {
  readonly root = new THREE.Group();
  private readonly body: THREE.Object3D;
  private readonly bones = new Map<string, THREE.Bone>();
  private rest = new Map<string, Rest>();
  private readonly turns = new Map<string, THREE.Quaternion>();
  private readonly fingers: [string, THREE.Vector3, number][] = [];
  /** strands of hair and skirt panels with bones of their own: how far down each bone is, and which side it is on */
  private readonly hair: { skirt: boolean;  name: string; k: number; seed: number; side: THREE.Vector3 }[] = [];
  /** the foot bones and how high they are when standing */
  private readonly soles: [THREE.Bone, number][] = [];
  private readonly spot = new THREE.Vector3();
  private readonly faceMaterial: THREE.MeshToonMaterial;
  private open: THREE.Texture | null = null;
  private shut: THREE.Texture | null = null;
  private wanted = "";
  private since = 0;
  private move: Move = "idle";
  private readonly offset: number;
  /** extra head turn, degrees */
  headTurn = 0;

  private constructor(readonly id: PersonId, source: THREE.Group, light: ShotLight) {
    this.offset = { beniffer: 0, suzu: 1.7, hana: 3.1, kyu: 4.4 }[id];
    this.body = SkeletonUtils.clone(source);
    this.root.add(this.body);
    this.faceMaterial = toon({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, light, true);
    this.faceMaterial.visible = false;
    const line = ink(0.0035);
    const skins: THREE.SkinnedMesh[] = [];
    this.body.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) skins.push(o);
      if (o instanceof THREE.Bone) this.bones.set(o.name, o);
    });
    for (const s of skins) {
      s.frustumCulled = false;
      const old = s.material as THREE.MeshStandardMaterial;
      if (old.name === "face") {
        s.material = this.faceMaterial;
        s.renderOrder = 3;
        continue;
      }
      if (old.map) old.map.anisotropy = 4;
      s.material = toon({ map: old.map, side: THREE.DoubleSide }, light);
      const outline = new THREE.SkinnedMesh(s.geometry, line);
      outline.position.copy(s.position); outline.quaternion.copy(s.quaternion); outline.scale.copy(s.scale);
      outline.bind(s.skeleton, s.bindMatrix);
      outline.frustumCulled = false;
      outline.layers.set(OUTLINES);
      s.parent!.add(outline);
    }
    this.prepare();
  }

  static async load(id: PersonId, light: ShotLight) {
    const person = new Person(id, await model(id), light);
    await person.setMood("neutral");
    return person;
  }

  private at(name: string) { return this.bones.get(name)?.getWorldPosition(new THREE.Vector3()) ?? null; }

  /** Arms up to a T first, so every move means the same on every character. */
  private prepare() {
    this.root.updateMatrixWorld(true);
    this.record();
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const a = this.at(side + "Arm"), f = this.at(side + "ForeArm");
      if (a && f) this.turn(side + "Arm", Z, sign * Math.atan2(a.y - f.y, Math.abs(f.x - a.x)) / RAD);
    }
    this.apply();
    this.root.updateMatrixWorld(true);
    this.record();
    for (const side of ["Left", "Right"]) for (const part of ["Foot", "ToeBase"]) {
      const b = this.bones.get(side + part);
      if (b) this.soles.push([b, b.getWorldPosition(new THREE.Vector3()).y]);
    }
    const head = this.at("Head"), hips = this.at("Hips");
    for (const n of this.bones.keys()) {
      const m = n.match(/^(hair|skirt)_(\d+)_(\d+)$/), skirt = m?.[1] === "skirt";
      // every panel starts at the middle of the hips, so its last bone says which side it hangs on
      const from = skirt ? hips : head, tip = skirt && m ? this.at(`skirt_${m[2]}_3`) : this.at(n);
      if (m && from && tip) this.hair.push({ name: n, skirt, k: +m[3], seed: (+m[2] * 7 + +m[3] * 3) % 11, side: tip.sub(from).setY(0).normalize() });
    }
    const down = new THREE.Vector3(0, -1, 0);
    for (const side of ["Left", "Right"]) for (const [f, amount] of [["Index", 0.22], ["Middle", 0.28], ["Ring", 0.34], ["Pinky", 0.4]] as const)
      for (let j = 1; j <= 3; j++) {
        const a = this.at(`${side}Hand${f}${j}`), b = this.at(`${side}Hand${f}${j + 1}`);
        if (!a || !b) continue;
        const axis = b.sub(a).normalize().cross(down);
        if (axis.lengthSq() > 1e-8) this.fingers.push([`${side}Hand${f}${j}`, axis.normalize(), [62, 92, 58][j - 1] * amount]);
      }
  }
  private record() {
    this.rest = new Map([...this.bones].map(([n, b]) => [n, { q: b.quaternion.clone(), p: b.position.clone(), w: b.getWorldQuaternion(new THREE.Quaternion()) }]));
  }
  /** Turn a bone about a world axis of its rest pose, in degrees. */
  private turn(name: string, axis: THREE.Vector3, deg: number) {
    const r = this.rest.get(name);
    if (!r || !deg) return;
    const q = r.w.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, deg * RAD)).multiply(r.w);
    const had = this.turns.get(name);
    if (had) had.multiply(q); else this.turns.set(name, q);
  }
  /** Point an upper arm and a forearm somewhere and face the palm a way, easing in from an arm that hangs. */
  private reach(side: "Left" | "Right", upper: number[], fore: number[], palm: number[], ease: number) {
    const sign = side === "Left" ? 1 : -1, out = new THREE.Vector3(sign, 0, 0);
    const towards = (v: number[], x: number) => new THREE.Vector3(x * sign, -1, 0.06).normalize().lerp(new THREE.Vector3(...v).normalize(), ease).normalize();
    const u = towards(upper, 0.32), f = towards(fore, 0.2);
    const arm = new THREE.Quaternion().setFromUnitVectors(out, u);
    const elbow = new THREE.Quaternion().setFromUnitVectors(u, f).multiply(arm);
    // roll the forearm until the palm, which looks down in a T, looks the right way
    const now = new THREE.Vector3(0, -1, 0).applyQuaternion(elbow).projectOnPlane(f).normalize();
    const want = new THREE.Vector3(...palm).projectOnPlane(f).normalize();
    const roll = Math.atan2(new THREE.Vector3().crossVectors(now, want).dot(f), now.dot(want)) * ease;
    elbow.premultiply(new THREE.Quaternion().setFromAxisAngle(f, roll));
    for (const [name, q] of [[side + "Arm", arm], [side + "ForeArm", arm.clone().invert().multiply(elbow)]] as const) {
      const w = this.rest.get(name)?.w;
      if (w) this.turns.set(name, w.clone().invert().multiply(q).multiply(w));
    }
  }
  /** The studio's swing for hair and skirt, the skirt only a little, in a ripple that runs round it. `push` is where the air goes and how hard, `gust` makes it flap, `flare` lifts it outwards. */
  private swing(t: number, push: THREE.Vector3, gust: number, flare: number) {
    const s = Math.sin, axis = new THREE.Vector3();
    for (const { name, skirt, k, seed, side } of this.hair) {
      const g = 1 + gust * (0.3 * s(t * 2.3 + seed) + 0.18 * s(t * 11.5 + seed * 3 + k * 1.7) - 0.15), flap = gust * 0.12 * s(t * 17 + seed * 5 + k * 2.1);
      const x = push.x * g + side.x * flare, z = push.z * g + side.z * flare;
      // hair that hangs down goes towards (x, z) when it turns about (-z, 0, x)
      axis.set(-z + push.x * flap + s(t * (1.3 + seed * 0.07) + seed + k * 0.6) * 0.02, 0, x + push.z * flap + Math.cos(t * 1.1 + seed) * 0.015);
      const amount = skirt ? Math.min(0.4, axis.length() * (0.15 + 0.1 * k)) * (0.5 + 0.5 * s(t * (gust ? 5.5 : 2.4) + Math.atan2(side.x, side.z) * 2 - k * 0.7)) : Math.min(gust ? 0.75 : 0.45, axis.length() * (0.35 + 0.15 * k));
      if (amount > 1e-4) this.turn(name, axis.normalize(), amount / RAD);
    }
  }
  private apply() {
    for (const [n, q] of this.turns) this.bones.get(n)!.quaternion.multiply(q);
    this.turns.clear();
  }

  async setMood(mood: string) {
    if (this.wanted === mood) return;
    this.wanted = mood;
    const [open, shut] = await Promise.all([face(this.id, mood), face(this.id, mood + "-blink")]);
    if (this.wanted !== mood) return;
    this.open = open; this.shut = shut;
    this.faceMaterial.map = open;
    this.faceMaterial.visible = true;
    this.faceMaterial.needsUpdate = true;
  }

  setMove(move: Move, now: number) {
    if (move === this.move) return;
    this.move = move;
    this.since = now;
  }

  /** The whole pose from the time alone. */
  update(now: number) {
    const s = Math.sin, r = (n: string, a: THREE.Vector3, d: number) => this.turn(n, a, d);
    const t = now + this.offset, k = Math.min(1, (now - this.since) / 0.5), ease = k * k * (3 - 2 * k);
    for (const [n, rest] of this.rest) this.bones.get(n)!.quaternion.copy(rest.q);
    const arms = (deg: number) => {
      r("LeftArm", Z, -deg); r("RightArm", Z, deg);
      r("LeftForeArm", Z, -6); r("RightForeArm", Z, 6);
      r("LeftArm", X, 4); r("RightArm", X, 4);
    };
    let bob = 0, spin = 0, gust = 0, flare = 0;
    const push = new THREE.Vector3();
    const breathe = () => { r("Spine1", X, s(t * 1.7) * 1.2); r("Head", Z, s(t * 0.45) * 2); };
    if (this.move === "walk" || this.move === "run") {
      const run = this.move === "run", w = t * (run ? 10 : 6.6), stride = run ? 38 : 24, bend = run ? 70 : 40;
      for (const [side, phase] of [["Left", 0], ["Right", Math.PI]] as const) {
        // a negative turn about X brings a leg forward, a positive one folds the knee
        const thigh = s(w + phase) * stride, knee = Math.max(0, Math.cos(w + phase + 0.3)) * bend + 4;
        r(side + "UpLeg", X, -thigh); r(side + "Leg", X, knee); r(side + "Foot", X, (thigh - knee) * 0.7);
        // the first turn asked for is the last one done, so this swings an arm that already hangs down
        r(side + "Arm", X, thigh * (run ? 1 : 0.75));
      }
      arms(run ? 66 : 72);
      if (run) { r("LeftForeArm", Y, -70); r("RightForeArm", Y, 70); r("Spine", X, 8); }
      r("Hips", Y, s(w) * 5); r("Spine1", Y, -s(w) * 6);
      if (run) bob = Math.abs(Math.cos(w)) * 0.05;
      push.z = -(run ? 0.22 : 0.06) - s(w * 2) * (run ? 0.08 : 0.03);
    } else if (this.move === "wave") {
      arms(72); breathe();
      this.reach("Right", [-0.75, -0.35, 0.5], [-0.12 + s(t * 8) * 0.3, 0.95, 0.2], [0, 0, 1], ease);
      r("Head", Z, -5 * ease);
    } else if (this.move === "hips") {
      arms(72 - 32 * ease); breathe();
      r("LeftForeArm", Z, -85 * ease); r("RightForeArm", Z, 85 * ease);
      r("LeftArm", Y, 12 * ease); r("RightArm", Y, -12 * ease); r("Head", Y, s(t * 0.6) * 4);
    } else if (this.move === "cross") {
      breathe();
      this.reach("Left", [0.3, -0.9, 0.3], [-0.9, 0.18, 0.4], [0, 0, -1], ease);
      this.reach("Right", [-0.3, -0.9, 0.2], [0.95, 0.05, 0.25], [0, 0, -1], ease);
    } else if (this.move === "look") {
      arms(72); breathe();
      const yaw = s((now - this.since) * 1.1) * 38;
      r("Head", Y, yaw * 0.8); r("Neck", Y, yaw * 0.3); r("Spine2", Y, yaw * 0.15);
    } else if (this.move === "twirl") {
      const p = Math.min(1, ((now - this.since) % 3.4) / 2.5);
      arms(60 - s(p * Math.PI) * 30); breathe();
      spin = p ** 1.4 * Math.PI * 2; bob = s(p * Math.PI) * 0.04; flare = s(p * Math.PI) * 0.9;
    } else if (this.move === "wind") {
      // the helicopter on the roof
      arms(70 + s(t * 1.7) * 1.5); breathe();
      r("Head", Y, -6 * ease); gust = ease; push.set(1.0, 0, -0.55).multiplyScalar(ease);
    } else {
      arms(72 + s(t * 1.7) * 1.5); breathe();
      r("Head", Y, s(t * 0.6) * 4); r("Hips", Y, s(t * 0.5) * 2);
    }
    if (this.headTurn) { r("Head", Y, this.headTurn * 0.7); r("Neck", Y, this.headTurn * 0.3); }
    for (const [n, axis, deg] of this.fingers) r(n, axis, deg);
    this.swing(t, push, gust, flare);
    this.apply();
    this.body.position.y = 0;
    this.body.rotation.y = spin;
    // whichever foot is lowest stands on the ground
    this.root.updateMatrixWorld(true);
    let low = Infinity;
    for (const [b, y] of this.soles) low = Math.min(low, this.root.worldToLocal(b.getWorldPosition(this.spot)).y - y);
    this.body.position.y = bob - (Number.isFinite(low) ? low : 0);
    if (this.open && this.shut) {
      const c = (t * 0.9 + 0.5) % 3.7, map = c < 0.13 ? this.shut : this.open;
      if (this.faceMaterial.map !== map) this.faceMaterial.map = map;
    }
  }
}

export function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
