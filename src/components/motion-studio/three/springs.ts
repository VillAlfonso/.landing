import * as THREE from "three";

export type Air = {
  /** Where the air goes, in the body's own directions, and how hard. */
  push: THREE.Vector3;
  /** How much the air comes in gusts, 0 to 1. */
  gust: number;
  /** Lifts everything outwards, for a spin. */
  flare: number;
};

type Link = {
  bone: THREE.Bone; rest: THREE.Quaternion; place: THREE.Vector3; to: THREE.Vector3;
  k: number; seed: number; side: THREE.Vector3; tip: THREE.Vector3; was: THREE.Vector3; root: THREE.Vector3;
};
type Chain = { skirt: boolean; anchor: THREE.Object3D; links: Link[] };

// how fast it springs back, how soon it settles, how much of the body's own
// movement it feels, how far a bone may turn from where it rests, and how much air it takes
const HAIR = { snap: 15, settle: 5, feel: 0.42, limit: 0.5, air: [0.35, 0.5, 0.65, 0.8] };
const SKIRT = { snap: 13, settle: 3.5, feel: 0.9, limit: 0.5, air: [0, 0.5, 0.65, 0.8] };

/**
 * Spring physics for the strands of hair and the skirt panels: every bone's tip has a speed of its own, is pulled
 * back to its rest shape and left behind when the body moves.
 */
export class Springs {
  private readonly chains: Chain[] = [];
  private last = NaN;
  private readonly spot = new THREE.Vector3();

  /** Call once, while the body stands in its rest pose with its matrices up to date. */
  constructor(bones: Map<string, THREE.Bone>) {
    const at = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());
    for (const [name, first] of bones) {
      const m = name.match(/^(hair|skirt)_(\d+)_0$/);
      if (!m || !first.parent) continue;
      const list = [0, 1, 2, 3].map((k) => bones.get(`${m[1]}_${m[2]}_${k}`)).filter((b): b is THREE.Bone => !!b);
      const side = at(list[list.length - 1]).sub(at(first.parent)).setY(0).normalize();
      const links = list.map((bone, k): Link => {
        // the last bone has nothing after it, so it goes on the way the one before it went
        const to = list[k + 1] ? list[k + 1].position.clone()
          : at(bone).sub(at(list[k - 1] ?? first.parent!)).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
        return { bone, rest: bone.quaternion.clone(), place: bone.position.clone(), to, k, seed: (+m[2] * 7 + k * 3) % 11, side, tip: new THREE.Vector3(), was: new THREE.Vector3(), root: new THREE.Vector3() };
      });
      this.chains.push({ skirt: m[1] === "skirt", anchor: first.parent, links });
    }
  }

  /** Move everything on to `now`. `body` is what turns with the character. */
  update(now: number, body: THREE.Object3D, air: Air) {
    if (!this.chains.length) return;
    const dt = now - this.last, at = body.getWorldPosition(new THREE.Vector3());
    // the first frame, a jump in time or a jump in place starts from a settled shape
    const fresh = !(dt >= 0 && dt < 0.25) || at.distanceTo(this.spot) > 0.6;
    this.last = now;
    this.spot.copy(at);
    if (fresh) { this.step(now, 0, body, air); return; }
    const n = Math.max(1, Math.ceil(dt * 60 - 0.2));
    for (let i = 1; i <= n; i++) this.step(now - dt + (dt * i) / n, dt / n, body, air);
  }

  private step(t: number, h: number, body: THREE.Object3D, air: Air) {
    const s = Math.sin, turn = body.getWorldQuaternion(new THREE.Quaternion()), scale = body.getWorldScale(new THREE.Vector3()).x;
    const q = new THREE.Quaternion(), p = new THREE.Vector3(), root = new THREE.Vector3(), restQ = new THREE.Quaternion();
    const restDir = new THREE.Vector3(), dir = new THREE.Vector3(), blow = new THREE.Vector3(), next = new THREE.Vector3(), swing = new THREE.Quaternion();
    for (const { skirt, anchor, links } of this.chains) {
      const spring = skirt ? SKIRT : HAIR;
      anchor.getWorldQuaternion(q); anchor.getWorldPosition(p);
      for (const l of links) {
        root.copy(l.place).multiplyScalar(scale).applyQuaternion(q).add(p);
        restQ.copy(q).multiply(l.rest);
        restDir.copy(l.to).applyQuaternion(restQ).normalize();
        const long = l.to.length() * scale;
        if (skirt && l.k === 0) dir.copy(restDir);
        else {
          const { k, seed } = l, g = 1 + air.gust * (0.3 * s(t * 2.3 + seed) + 0.25 * s(t * 11.5 + seed * 3 + k * 1.7) - 0.15);
          // a little breath of air even when she stands still
          blow.copy(air.push).multiplyScalar(g).addScaledVector(l.side, air.flare);
          blow.x += s(t * 1.3 + seed) * 0.03; blow.z += Math.cos(t * 1.1 + seed) * 0.03;
          dir.copy(restDir).addScaledVector(blow.applyQuaternion(turn), spring.air[k]).normalize();
          if (h > 0) {
            // most of a step goes along with her, only the rest leaves it behind
            next.copy(root).sub(l.root).multiplyScalar(1 - spring.feel);
            l.tip.add(next); l.was.add(next);
            next.copy(l.tip).sub(l.was).multiplyScalar(Math.exp(-spring.settle * h)).add(l.tip);
            next.addScaledVector(dir.multiplyScalar(long).add(root).sub(l.tip), spring.snap * spring.snap * h * h);
            dir.copy(next).sub(root).normalize();
          }
          const off = dir.angleTo(restDir);
          if (off > spring.limit) dir.lerp(restDir, 1 - spring.limit / off).normalize();
        }
        next.copy(dir).multiplyScalar(long).add(root);
        l.was.copy(h > 0 ? l.tip : next); l.tip.copy(next); l.root.copy(root);
        swing.setFromUnitVectors(restDir, dir).multiply(restQ);
        l.bone.quaternion.copy(q.invert().multiply(swing));
        q.copy(swing); p.copy(root);
      }
    }
  }
}
