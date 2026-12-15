/**
 * SwiftUI springs for the web. The physics is SwiftUI's own `Spring`, matched
 * to machine precision against `Spring.value(target:initialVelocity:time:)`:
 *
 *   ω₀ = 2π / duration
 *   ζ  = 1 − bounce          (bounce ≥ 0)
 *   ζ  = 1 / (1 + bounce)    (bounce < 0)
 *
 * One spring gives you a CSS `linear()` easing, Web Animations timing, the
 * stiffness/damping/mass that Motion (and other physics libraries) take, and
 * the raw position and velocity at any time.
 */

export type SpringInput =
  | { duration?: number; bounce?: number }
  | { response: number; dampingRatio: number }
  | { stiffness: number; damping: number; mass?: number };

export type MotionTransition = { type: "spring"; stiffness: number; damping: number; mass: number };

export type Spring = {
  /** Perceptual duration in seconds (SwiftUI `duration`). */
  readonly duration: number;
  /** −1…1. Negative is overdamped, 0 is critically damped, positive overshoots. */
  readonly bounce: number;
  /** Same as `duration` (SwiftUI's older name). */
  readonly response: number;
  readonly dampingRatio: number;
  /** Physical parameters, mass 1 unless you gave one. */
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
  /** Seconds until the motion stays within 0.1 % of the target. */
  readonly settlingDuration: number;
  /**
   * Position, from 0 at t = 0 to 1 at rest. `velocity` is the starting speed
   * in (distance to target) per second, like SwiftUI's `initialVelocity`.
   */
  value(time: number, velocity?: number): number;
  /** Speed in (distance to target) per second. */
  velocity(time: number, velocity?: number): number;
  /** CSS `linear()` easing that traces the spring (starting at rest). */
  readonly easing: string;
  /** `"0.8s linear(…)"`: duration and easing for a CSS `transition` or `animation`. */
  readonly css: string;
  /** Web Animations timing: `el.animate(keyframes, spring.timing)`. */
  readonly timing: { duration: number; easing: string };
  /** Motion transition: `<motion.div transition={spring.motion} />`. */
  readonly motion: MotionTransition;
};

const TAU = 2 * Math.PI;
const SETTLE = 0.001;

function params(input: SpringInput): { w0: number; z: number; mass: number } {
  if ("stiffness" in input) {
    const mass = input.mass ?? 1;
    const w0 = Math.sqrt(input.stiffness / mass);
    return { w0, z: input.damping / (2 * Math.sqrt(input.stiffness * mass)), mass };
  }
  if ("response" in input) return { w0: TAU / input.response, z: input.dampingRatio, mass: 1 };
  const duration = input.duration ?? 0.5;
  const bounce = Math.min(1, Math.max(-1, input.bounce ?? 0));
  if (!(duration > 0)) throw new RangeError("spring duration must be > 0");
  // bounce −1 would be infinitely overdamped: clamp just short of it
  const z = bounce >= 0 ? 1 - bounce : 1 / Math.max(1e-6, 1 + bounce);
  return { w0: TAU / duration, z, mass: 1 };
}

/** Position and velocity of x(t) going from 0 to 1, with x'(0) = v0. */
function solve(w0: number, z: number, t: number, v0: number): [number, number] {
  if (t <= 0) return [0, v0];
  const x0 = -1; // displacement from the target at t = 0
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    const a = x0;
    const b = (v0 + z * w0 * x0) / wd;
    const e = Math.exp(-z * w0 * t);
    const c = Math.cos(wd * t);
    const s = Math.sin(wd * t);
    const x = e * (a * c + b * s);
    const dx = e * ((b * wd - z * w0 * a) * c - (a * wd + z * w0 * b) * s);
    return [1 + x, dx];
  }
  if (Math.abs(z - 1) < 1e-9) {
    const b = v0 + w0 * x0;
    const e = Math.exp(-w0 * t);
    return [1 + e * (x0 + b * t), e * (b - w0 * (x0 + b * t))];
  }
  const r = Math.sqrt(z * z - 1);
  const s1 = -w0 * (z - r);
  const s2 = -w0 * (z + r);
  const a = (v0 - s2 * x0) / (s1 - s2);
  const b = x0 - a;
  return [1 + a * Math.exp(s1 * t) + b * Math.exp(s2 * t), a * s1 * Math.exp(s1 * t) + b * s2 * Math.exp(s2 * t)];
}

function settle(w0: number, z: number): number {
  // step forward until the envelope is safely below the threshold, then find the last excursion
  const step = 1 / 1000;
  let last = 0;
  let quiet = 0;
  for (let t = step; t < 60; t += step) {
    if (Math.abs(1 - solve(w0, z, t, 0)[0]) > SETTLE) {
      last = t;
      quiet = 0;
    } else if ((quiet += step) > TAU / w0 && t > last + TAU / w0) break;
  }
  return Math.ceil((last + step) * 1000) / 1000;
}

const round = (v: number, d = 4) => {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return Object.is(r, -0) ? 0 : r;
};

/** CSS `linear()` points: as few as keep the curve within `tolerance` everywhere. */
function linearEasing(w0: number, z: number, seconds: number, tolerance = 0.002): string {
  const at = (p: number) => (p >= 1 ? 1 : solve(w0, z, p * seconds, 0)[0]);
  for (let n = 16; ; n = Math.ceil(n * 1.3)) {
    const pts = Array.from({ length: n + 1 }, (_, i) => round(at(i / n)));
    let worst = 0;
    for (let k = 0; k < n * 8 && worst <= tolerance; k++) {
      const p = (k + 0.5) / (n * 8);
      const i = Math.floor(p * n);
      const f = p * n - i;
      worst = Math.max(worst, Math.abs(at(p) - (pts[i]! + (pts[i + 1]! - pts[i]!) * f)));
    }
    if (worst <= tolerance || n > 400) return `linear(${pts.join(", ")})`;
  }
}

/** A SwiftUI spring. With no arguments: duration 0.5, bounce 0, which is `.smooth` and `Animation.spring`. */
export function spring(input: SpringInput = {}): Spring {
  const { w0, z, mass } = params(input);
  const duration = TAU / w0;
  const bounce = z <= 1 ? 1 - z : 1 / z - 1;
  const stiffness = w0 * w0 * mass;
  const damping = 2 * z * w0 * mass;
  const settlingDuration = settle(w0, z);
  let easing: string | undefined;
  const lazyEasing = () => (easing ??= linearEasing(w0, z, settlingDuration));
  return {
    duration,
    bounce,
    response: duration,
    dampingRatio: z,
    stiffness,
    damping,
    mass,
    settlingDuration,
    value: (t, v = 0) => solve(w0, z, t, v)[0],
    velocity: (t, v = 0) => solve(w0, z, t, v)[1],
    get easing() {
      return lazyEasing();
    },
    get css() {
      return `${settlingDuration}s ${lazyEasing()}`;
    },
    get timing() {
      return { duration: Math.round(settlingDuration * 1000), easing: lazyEasing() };
    },
    motion: { type: "spring", stiffness: round(stiffness, 3), damping: round(damping, 3), mass },
  };
}

export type PresetOptions = { duration?: number; extraBounce?: number };

/** SwiftUI `.smooth(duration:extraBounce:)`: no bounce. */
export const smoothSpring = ({ duration = 0.5, extraBounce = 0 }: PresetOptions = {}) => spring({ duration, bounce: extraBounce });
/** SwiftUI `.snappy(duration:extraBounce:)`: bounce 0.15. */
export const snappySpring = ({ duration = 0.5, extraBounce = 0 }: PresetOptions = {}) => spring({ duration, bounce: 0.15 + extraBounce });
/** SwiftUI `.bouncy(duration:extraBounce:)`: bounce 0.3. */
export const bouncySpring = ({ duration = 0.5, extraBounce = 0 }: PresetOptions = {}) => spring({ duration, bounce: 0.3 + extraBounce });

/** `.smooth`: duration 0.5, bounce 0. Also SwiftUI's `Animation.spring`. */
export const smooth: Spring = /* @__PURE__ */ smoothSpring();
/** `.snappy`: duration 0.5, bounce 0.15. */
export const snappy: Spring = /* @__PURE__ */ snappySpring();
/** `.bouncy`: duration 0.5, bounce 0.3. */
export const bouncy: Spring = /* @__PURE__ */ bouncySpring();
