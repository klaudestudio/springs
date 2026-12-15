import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { spring as motionSpring } from "motion";
import { bouncy, bouncySpring, smooth, smoothSpring, snappy, snappySpring, spring, type Spring } from "../src/index";

type Sample = { t: number; v: number; dv: number };
type Case = { name: string; duration: number; bounce: number; response: number; dampingRatio: number; stiffness: number; damping: number; mass: number; settlingDuration: number; samples: Sample[] };
const apple: { cases: Case[]; initialVelocity: Sample[] } = JSON.parse(
  readFileSync(new URL("./fixtures/apple-springs.json", import.meta.url), "utf8"),
);

const ours = (c: Case): Spring => {
  if (c.name.startsWith("mass")) return spring({ stiffness: c.stiffness, damping: c.damping, mass: c.mass });
  if (c.name.startsWith("response")) return spring({ response: c.response, dampingRatio: c.dampingRatio });
  if (c.name.startsWith("smooth(")) return smoothSpring({ duration: 0.3, extraBounce: 0.1 });
  if (c.name.startsWith("snappy(")) return snappySpring({ duration: 0.3, extraBounce: 0.1 });
  if (c.name.startsWith("bouncy(")) return bouncySpring({ duration: 0.3, extraBounce: 0.1 });
  if (c.name === "smooth") return smooth;
  if (c.name === "snappy") return snappy;
  if (c.name === "bouncy") return bouncy;
  return spring({ duration: c.duration, bounce: c.bounce });
};

describe("matches SwiftUI's Spring", () => {
  it(`has ${apple.cases.length} reference springs`, () => expect(apple.cases.length).toBeGreaterThan(40));
  for (const c of apple.cases) {
    it(`${c.name}: position and velocity over 2 s`, () => {
      const s = ours(c);
      let worst = 0;
      for (const p of c.samples) worst = Math.max(worst, Math.abs(s.value(p.t) - p.v));
      expect(worst).toBeLessThan(1e-9);
      if (c.dampingRatio <= 1) {
        for (const p of c.samples) expect(Math.abs(s.velocity(p.t) - p.dv)).toBeLessThan(1e-7);
      } else {
        // Apple's Spring.velocity() reports the true speed + 1 for overdamped springs.
        // Positions equal Apple's (above), so check that ours is the exact derivative of them.
        for (const p of c.samples) {
          if (p.t === 0) continue;
          const h = 1e-6;
          const slope = (s.value(p.t + h) - s.value(p.t - h)) / (2 * h);
          expect(Math.abs(s.velocity(p.t) - slope)).toBeLessThan(1e-4 * Math.max(1, Math.abs(slope)));
          expect(p.dv - s.velocity(p.t)).toBeCloseTo(1, 6);
        }
      }
      expect(s.duration).toBeCloseTo(c.duration, 9);
      expect(s.bounce).toBeCloseTo(c.bounce, 9);
      expect(s.dampingRatio).toBeCloseTo(c.dampingRatio, 9);
    });
  }
  it("carries an initial velocity like value(target:initialVelocity:time:)", () => {
    const s = spring({ duration: 0.5, bounce: 0.2 });
    for (const p of apple.initialVelocity) expect(Math.abs(s.value(p.t, 3) - p.v)).toBeLessThan(1e-9);
  });
  it("presets are SwiftUI's", () => {
    expect([smooth.bounce, snappy.bounce, bouncy.bounce]).toEqual([0, 0.15, 0.3].map((b) => expect.closeTo(b, 12)));
    expect(smooth.duration).toBeCloseTo(0.5, 12);
  });
});

describe("outputs", () => {
  const parse = (e: string) => e.slice(7, -1).split(",").map(Number);
  for (const s of [smooth, snappy, bouncy, spring({ duration: 0.3, bounce: 0.8 }), spring({ duration: 0.4, bounce: -0.5 })]) {
    it(`linear() traces the spring (bounce ${s.bounce.toFixed(2)}) within 0.002`, () => {
      const pts = parse(s.easing);
      const n = pts.length - 1;
      let worst = 0;
      for (let k = 0; k <= 2000; k++) {
        const p = k / 2000;
        const i = Math.min(n - 1, Math.floor(p * n));
        const f = p * n - i;
        const lin = pts[i]! + (pts[i + 1]! - pts[i]!) * f;
        worst = Math.max(worst, Math.abs(lin - (p === 1 ? 1 : s.value(p * s.settlingDuration))));
      }
      expect(worst).toBeLessThanOrEqual(0.0021);
      expect(pts[0]).toBe(0);
      expect(pts[n]).toBe(1);
    });
  }
  it("settles within 0.1 %", () => {
    for (const s of [smooth, snappy, bouncy]) {
      for (let t = s.settlingDuration; t < s.settlingDuration + 2; t += 0.001) expect(Math.abs(1 - s.value(t))).toBeLessThanOrEqual(0.001);
    }
  });
  it("css and timing agree", () => {
    expect(snappy.css).toBe(`${snappy.settlingDuration}s ${snappy.easing}`);
    expect(snappy.timing).toEqual({ duration: Math.round(snappy.settlingDuration * 1000), easing: snappy.easing });
  });
});

describe("Motion runs the same curve", () => {
  for (const c of apple.cases.filter((c) => /^(smooth|snappy|bouncy)$|spring\(0\.5,/.test(c.name))) {
    it(`${c.name} through motion's spring()`, () => {
      const m = ours(c).motion;
      const g = motionSpring({ keyframes: [0, 1], ...m, restDelta: 1e-6, restSpeed: 1e-6 });
      let worst = 0;
      for (const p of c.samples) if (p.t <= 1.5) worst = Math.max(worst, Math.abs(g.next(p.t * 1000).value - p.v));
      expect(worst).toBeLessThan(1e-3);
    });
  }
});

describe("Motion's own visualDuration and bounce (documented in the README)", () => {
  const cases = apple.cases.filter((c) => c.name.startsWith("spring("));
  const err = (c: Case) => {
    const g = motionSpring({ keyframes: [0, 1], visualDuration: c.duration / 1.2, bounce: c.bounce, restDelta: 1e-6, restSpeed: 1e-6 });
    return Math.max(...c.samples.filter((p) => p.t <= 1.5).map((p) => Math.abs(g.next(p.t * 1000).value - p.v)));
  };
  it("visualDuration = duration / 1.2 is SwiftUI's spring for bounce >= 0", () => {
    for (const c of cases.filter((c) => c.bounce >= 0)) expect(err(c)).toBeLessThan(1e-6);
  });
  it("but not for negative bounce", () => {
    for (const c of cases.filter((c) => c.bounce <= -0.2)) expect(err(c)).toBeGreaterThan(0.05);
  });
});
