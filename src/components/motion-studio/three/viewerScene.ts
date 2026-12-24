import * as THREE from "three";
import { Pace } from "./pace";
import { calm, OUTLINES, Person, shotLight, type Move, type PersonId } from "./person";

/** One character on a small stage that can be turned, for the people section. Import it lazily. */
export class ViewerScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly pace: Pace;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  private readonly light = shotLight();
  private readonly paper = new THREE.Color();
  private readonly disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 64), new THREE.MeshBasicMaterial());
  private readonly edge = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.632, 64), new THREE.MeshBasicMaterial());
  private readonly loaded = new Map<PersonId, Promise<Person>>();
  private readonly still = calm();
  private person: Person | null = null;
  private wanted: PersonId | null = null;
  private yaw = -0.35;
  private spin = 0;
  private held = false;
  private close = 0;
  private closeTo = 0;
  private clock = 0;
  private last = 0;
  private frame = 0;
  private running = false;
  private gone = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    this.pace = new Pace(this.renderer);
    this.camera.layers.enable(OUTLINES);
    this.scene.background = this.paper;
    this.disc.rotation.x = this.edge.rotation.x = -Math.PI / 2;
    this.disc.position.y = -0.006; this.edge.position.y = -0.004;
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-2, 3.2, 4);
    this.scene.add(this.disc, this.edge, sun, new THREE.HemisphereLight(0xffffff, 0xd8d2c6, 1.5));
    this.setTheme();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onBack);
  }

  /** Puts a character on the stage. Resolves false when a later pick took over. */
  async show(id: PersonId, mood: string, move: Move) {
    this.wanted = id;
    let p = this.loaded.get(id);
    if (!p) {
      p = Person.load(id, this.light);
      p.catch(() => this.loaded.delete(id));
      this.loaded.set(id, p);
    }
    const person = await p;
    await person.setMood(mood);
    if (this.wanted !== id || this.gone) return false;
    if (this.person) this.scene.remove(this.person.root);
    this.person = person;
    person.setMove(move, this.still ? this.clock - 1 : this.clock);
    this.scene.add(person.root);
    this.draw();
    return true;
  }
  async setMood(mood: string) { await this.person?.setMood(mood); this.draw(); }
  setMove(move: Move) { this.person?.setMove(move, this.still ? this.clock - 1 : this.clock); this.draw(); }
  setClose(on: boolean) { this.closeTo = on ? 1 : 0; if (this.still) this.close = this.closeTo; this.draw(); }
  hold(on: boolean) { this.held = on; }
  turn(rad: number) { this.yaw += rad; this.spin = this.still ? 0 : rad; this.draw(); }

  setTheme() {
    const css = getComputedStyle(document.documentElement);
    this.paper.set(css.getPropertyValue("--paper").trim() || "#f6f5f0");
    const ink = new THREE.Color(css.getPropertyValue("--ink").trim() || "#17150f");
    this.disc.material.color.copy(this.paper).lerp(ink, 0.09);
    this.edge.material.color.copy(this.paper).lerp(ink, 0.45);
    this.draw();
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.pace.ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.draw();
  }
  start() { if (this.running || this.gone) return; this.running = true; this.last = performance.now(); this.pace.restart(); this.frame = requestAnimationFrame(this.tick); }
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
  private draw() { if (!this.running && !this.gone && this.canvas.clientWidth) this.render(0); }

  private render(dt: number) {
    if (!this.still) this.clock += dt;
    if (!this.held && this.spin) { this.yaw += this.spin; this.spin *= Math.exp(-5 * dt); if (Math.abs(this.spin) < 1e-4) this.spin = 0; }
    this.close += (this.closeTo - this.close) * (1 - Math.exp(-6 * dt));
    if (this.person) { this.person.root.rotation.y = this.yaw; this.person.update(this.clock); }
    // far enough back that a narrow canvas still holds the arms
    const wide = Math.max(1, 0.62 / this.camera.aspect), far = 4.35 * wide, y = THREE.MathUtils.lerp(0.84, 1.42, this.close);
    this.camera.position.set(0, y + THREE.MathUtils.lerp(0.18, 0, this.close), THREE.MathUtils.lerp(far, 1.35 * wide, this.close));
    this.camera.lookAt(0, y, 0);
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.stop(); this.gone = true;
    this.canvas.removeEventListener("webglcontextlost", this.onLost); this.canvas.removeEventListener("webglcontextrestored", this.onBack);
    for (const m of [this.disc, this.edge]) { m.geometry.dispose(); m.material.dispose(); }
    this.renderer.dispose();
  }
}
