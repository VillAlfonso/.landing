import type { WebGLRenderer } from "three";

const SHARPNESS = [1.5, 1.25, 1, 0.75];
const SLOW = 1000 / 40;
// a touch over 60, so a 60 Hz screen never has a frame skipped
const GAP = 1000 / 62;

/**
 * Keeps a 3D view light: at most about 60 frames a second whatever the screen does, and fewer pixels on a machine that
 * can't keep up. It only ever steps down, so the picture doesn't flicker between sizes.
 */
export class Pace {
  private step = 0;
  private due = 0;
  private last = 0;
  private spent = 0;
  private count = 0;

  constructor(private readonly renderer: WebGLRenderer) {}

  get ratio() { return Math.min(window.devicePixelRatio || 1, SHARPNESS[this.step]); }

  restart() { this.last = this.spent = this.count = this.due = 0; }

  /** Whether to draw on this animation frame. */
  ready(now: number) {
    if (now < this.due - 2) return false;
    this.due = Math.max(this.due + GAP, now);
    const gap = now - this.last;
    this.last = now;
    // a long gap is a hidden tab or a model loading, not a slow graphics card
    if (gap > 250) { this.spent = this.count = 0; return true; }
    this.spent += gap;
    if (++this.count === 45) {
      if (this.spent / this.count > SLOW) this.lower();
      this.spent = this.count = 0;
    }
    return true;
  }

  private lower() {
    const was = this.renderer.getPixelRatio();
    while (this.step < SHARPNESS.length - 1) {
      this.step++;
      if (this.ratio < was) { this.renderer.setPixelRatio(this.ratio); return; }
    }
  }
}
