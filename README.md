# @klaudestudio/springs

SwiftUI's springs for the web: `.smooth`, `.snappy`, `.bouncy` and `.spring(duration:bounce:)`. One spring gives you a CSS easing, Web Animations timing, and a [Motion](https://motion.dev) transition, all tracing exactly the curve SwiftUI animates.

<p align="center"><img src="media/demo.gif" alt="Squares on SwiftUI springs, next to the same springs in Motion and in CSS" width="640"></p>
<p align="center"><sub>SwiftUI in the iOS Simulator, then Motion with <code>.motion</code>, then CSS with <code>.css</code>, all with the same continuous corners. The last move is reversed mid-flight: SwiftUI and Motion keep their momentum, CSS starts again from rest.</sub></p>

**[Docs and playground → kit.klaude.studio/springs](https://kit.klaude.studio/springs)**

[![npm](https://img.shields.io/npm/v/@klaudestudio/springs?color=171717&label=npm)](https://www.npmjs.com/package/@klaudestudio/springs)
![gzip](https://img.shields.io/badge/gzip-1.1%20kB-171717)
![dependencies](https://img.shields.io/badge/dependencies-0-171717)

- **Apple's physics, exactly.** Positions match SwiftUI's own `Spring.value(target:initialVelocity:time:)` to about 1e-15, across 48 springs.
- **Works with what you already use:** CSS transitions, Tailwind, `element.animate()`, Motion for React and Vue, or plain JavaScript.
- **Same names as SwiftUI.** `duration` and `bounce` mean what they mean in SwiftUI, and the presets are Apple's presets.
- **Light.** About 1.1 kB gzipped, with no dependencies. There's also a ready-made CSS file.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [API](#api)
- [CSS or Motion?](#css-or-motion)
- [Do you need this with Motion?](#do-you-need-this-with-motion)
- [How it matches SwiftUI](#how-it-matches-swiftui)
- [Browser support](#browser-support)
- [Gotchas](#gotchas)
- [For AI coding agents](#for-ai-coding-agents)

## Install

```sh
npm i @klaudestudio/springs
# or: pnpm add / yarn add / bun add @klaudestudio/springs
```

## Quick start

### Motion (React, Vue or vanilla)

```tsx
import { motion } from "motion/react";
import { snappy, bouncy, spring } from "@klaudestudio/springs";

<motion.div animate={{ x: 100 }} transition={snappy.motion} />
<motion.button whileTap={{ scale: 0.95 }} transition={bouncy.motion} />
<motion.div layout transition={spring({ duration: 0.4, bounce: 0.2 }).motion} />
```

`snappy.motion` is plain data, `{ type: "spring", stiffness: 157.914, damping: 21.363, mass: 1 }`. Motion is never imported by this package, so the same object works in any library that takes stiffness, damping and mass.

### CSS

```css
@import "@klaudestudio/springs/springs.css";

.card {
  transition: transform var(--spring-snappy-duration) var(--spring-snappy);
}
.card:hover {
  transform: scale(1.03);
}
```

The CSS file defines `--spring-smooth`, `--spring-snappy` and `--spring-bouncy`, each with a matching `--spring-*-duration`.

Or set a transition from JavaScript:

```ts
import { spring } from "@klaudestudio/springs";

el.style.transition = `transform ${spring({ duration: 0.4, bounce: 0.25 }).css}`;
```

### Tailwind v4

```css
@import "@klaudestudio/springs/springs.css";

@theme {
  --ease-snappy: var(--spring-snappy);
  --ease-bouncy: var(--spring-bouncy);
}
```

```html
<button class="transition-transform duration-[0.698s] ease-snappy hover:scale-105">…</button>
```

The `duration-[…]` value is the spring's `settlingDuration`; the table below lists it for each preset.

### Web Animations

```ts
import { bouncy } from "@klaudestudio/springs";

el.animate([{ transform: "scale(0.8)" }, { transform: "scale(1)" }], bouncy.timing);
```

### Plain JavaScript (canvas, scroll, gestures)

```ts
import { smooth } from "@klaudestudio/springs";

smooth.value(0.1);      // 0.358: position at 100 ms, from 0 at the start to 1 at rest
smooth.velocity(0.1);   // speed in (distance to target) per second
smooth.value(0.1, 3);   // the same, starting with velocity 3 (like a flick)
```

## API

### `spring(input?)`

```ts
function spring(input?:
  | { duration?: number; bounce?: number }              // SwiftUI .spring(duration:bounce:), default 0.5, 0
  | { response: number; dampingRatio: number }          // SwiftUI .spring(response:dampingFraction:)
  | { stiffness: number; damping: number; mass?: number } // physical parameters
): Spring;
```

| `Spring` member | What it is |
| --- | --- |
| `duration`, `bounce` | SwiftUI's parameters. `bounce` runs from −1 to 1: negative is overdamped (slower, no overshoot), 0 is critically damped, positive overshoots. |
| `response`, `dampingRatio` | The older SwiftUI names. `response` equals `duration`. |
| `stiffness`, `damping`, `mass` | The equivalent physical spring. |
| `settlingDuration` | Seconds until the motion stays within 0.1 % of the target. |
| `value(t, velocity?)` | Position at `t` seconds: 0 at the start, 1 at rest. |
| `velocity(t, velocity?)` | Speed at `t`, in (distance to target) per second. |
| `easing` | A CSS `linear()` easing that traces the spring to within 0.002. |
| `css` | `"0.698s linear(…)"`: duration and easing, ready for `transition`. |
| `timing` | `{ duration, easing }` (ms), for `element.animate()`. |
| `motion` | `{ type: "spring", stiffness, damping, mass }`, for Motion. |

### Presets

| Export | SwiftUI | Duration | Bounce | Settles in |
| --- | --- | --- | --- | --- |
| `smooth` | `.smooth`, and `Animation.spring` | 0.5 | 0 | 0.736 s |
| `snappy` | `.snappy` | 0.5 | 0.15 | 0.698 s |
| `bouncy` | `.bouncy` | 0.5 | 0.3 | 0.82 s |

With custom values, like SwiftUI's `.snappy(duration:extraBounce:)`:

```ts
import { smoothSpring, snappySpring, bouncySpring } from "@klaudestudio/springs";

snappySpring({ duration: 0.3, extraBounce: 0.1 }); // duration 0.3, bounce 0.25
```

## CSS or Motion?

A CSS `linear()` easing replays a recorded curve, so it always starts at rest. If a CSS transition is interrupted halfway, the new one starts from zero speed and you see a small hitch. SwiftUI and Motion instead carry the current velocity into the new animation.

- **Hover, enter and exit animations, and anything rarely interrupted:** CSS is lighter and needs no JavaScript.
- **Drags, toggles that can flip mid-flight, and layout animations:** use `.motion` with Motion. It continues smoothly, as SwiftUI does.
- **Your own animation loop:** `value(t, velocity)` and `velocity(t, velocity)` let you restart from the current speed yourself.

## Do you need this with Motion?

For a spring that never goes below zero bounce, not really. Motion's `visualDuration` and `bounce` use SwiftUI's formula with the duration stretched by 1.2, so dividing by 1.2 gives exactly SwiftUI's spring:

```tsx
// identical to SwiftUI's .snappy, with no package
<motion.div animate={{ x: 100 }} transition={{ type: "spring", visualDuration: 0.5 / 1.2, bounce: 0.15 }} />
```

The tests check this against Apple's samples: it matches to machine precision for every bounce from 0 to 0.8.

This package still helps with Motion when you want:

- **Negative bounce** (overdamped, slower with no overshoot). Motion caps damping at critical, so `bounce: -0.5` in Motion behaves like `bounce: 0`. `.motion` gives the real overdamped spring.
- **SwiftUI's names**: `snappy`, `bouncySpring({ extraBounce })` and the rest, instead of remembering the 1.2.
- **The same spring outside Motion**: in CSS, `element.animate()` or your own loop.

## How it matches SwiftUI

A small Swift tool (in [`reference/`](./reference)) asks SwiftUI's own `Spring` for its parameters and its position and velocity every 5 ms over 2 seconds. It covers the presets, `extraBounce` variants, `response`/`dampingRatio`, a custom mass, and a grid of 5 durations × 8 bounces from −0.8 to 0.8. The tests compare every sample.

**What SwiftUI does:**
- The natural frequency is ω₀ = 2π ÷ duration.
- The damping ratio is 1 − bounce, or 1 ÷ (1 + bounce) when bounce is negative.
- `.snappy` is bounce 0.15, `.bouncy` is bounce 0.3, and `extraBounce` adds to that.

**Results:**
- **Position:** within about 1e-15 for all 48 springs, which is machine precision.
- **Motion:** running Motion's own `spring()` with these numbers stays within 0.00003 of Apple's curve. The only difference comes from rounding stiffness and damping to three decimals.
- **CSS:** the `linear()` easing stays within 0.002 of the curve, invisible at any size.

**Two quirks in Apple's API, found along the way:**
- For negative bounce, Apple's `Spring.stiffness` doesn't match the motion Apple actually animates. This package derives stiffness from the motion, so `.motion` is right.
- For overdamped springs, Apple's `Spring.velocity()` returns the true speed plus 1. This package returns the true speed, which is the derivative of Apple's own positions.

**Not copied:** Apple's `settlingDuration`. For bouncy springs I couldn't recover its exact rule. This package uses "stays within 0.1 % of the target", which only decides when the CSS easing ends.

## Browser support

- **`linear()` easing** (`easing`, `css`, `timing`, `springs.css`): Safari 17.2+, Chrome 113+, Firefox 112+.
- **`motion`, `value` and `velocity`:** these are plain numbers and work everywhere.

## Gotchas

- **CSS needs the duration as well as the easing.** `linear()` only shapes the curve; the length comes from `settlingDuration`. Use the `css`, `timing` or `--spring-*-duration` values, not your own duration.
- **Interrupted CSS transitions lose momentum.** See [CSS or Motion?](#css-or-motion).
- **`bounce` is clamped to −1…1,** as in SwiftUI.
- **Motion's `visualDuration` is not SwiftUI's `duration`.** Motion stretches it by 1.2, so `{ visualDuration: 0.5, bounce: 0.3 }` is slower than `.bouncy`. Divide by 1.2, or use `.motion`. See [Do you need this with Motion?](#do-you-need-this-with-motion).

## For AI coding agents

The package ships a [`SKILL.md`](./SKILL.md), which you can also import from `@klaudestudio/springs/SKILL.md`. It tells coding agents when and how to use the package.

## Author

Made by **Klaude Studio**. Follow [@briedbotato on X](https://x.com/briedbotato).
Part of **KlaudeKit**, Apple's UI details rebuilt for the web: [kit.klaude.studio](https://kit.klaude.studio).
Sister packages: [`@klaudestudio/numeric-text`](https://github.com/klaudestudio/numeric-text), [`@klaudestudio/corners`](https://github.com/klaudestudio/corners), [`@klaudestudio/scroll-edge`](https://github.com/klaudestudio/scroll-edge).

## License

MIT
