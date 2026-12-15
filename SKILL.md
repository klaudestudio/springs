---
name: klaudestudio-springs
description: Use SwiftUI's spring animations (.smooth, .snappy, .bouncy, .spring(duration:bounce:)) on the web with @klaudestudio/springs. Use when a UI should animate like iOS, when asked for spring easing, "iOS-like" or "Apple-like" motion, CSS spring curves, or Motion/Framer Motion transitions matching SwiftUI.
---

# @klaudestudio/springs

SwiftUI's springs, matched to Apple's `Spring` to machine precision. A single `Spring` provides a CSS `linear()` easing, Web Animations timing, and a Motion transition. Zero dependencies, about 1.1 kB gz.

## Install

```sh
npm i @klaudestudio/springs
```

## Pick the output

| Situation | Use |
| --- | --- |
| Motion (`motion/react`, Framer Motion) | `transition={snappy.motion}` |
| CSS transition or animation | `@import "@klaudestudio/springs/springs.css"`, then `transition: transform var(--spring-snappy-duration) var(--spring-snappy)` |
| CSS set from JS | ``el.style.transition = `transform ${snappy.css}` `` |
| `element.animate()` | `el.animate(keyframes, snappy.timing)` |
| Custom loop (canvas, gestures) | `s.value(t, v0)` and `s.velocity(t, v0)`: 0 at the start, 1 at rest |

Presets: `smooth` (bounce 0, SwiftUI's default `.spring`), `snappy` (0.15) and `bouncy` (0.3), all 0.5 s. For custom values use `spring({ duration, bounce })`, or `snappySpring({ duration, extraBounce })` and the like.

## Rules

- Use **`.motion` for anything that can be interrupted** (drags, toggles, layout). CSS `linear()` always restarts from rest, but Motion carries velocity, as SwiftUI does.
- In CSS, always pair the easing with the spring's own duration (`settlingDuration`, `--spring-*-duration`, `.css` or `.timing`). Never pick a duration yourself.
- Motion's `visualDuration` is SwiftUI's `duration` × 1.2. `{ visualDuration: d / 1.2, bounce: b }` equals SwiftUI's `spring(duration: d, bounce: b)` for bounce ≥ 0, with no package needed. For negative bounce Motion caps the damping, so use `.motion`.
- `bounce` runs from −1 to 1. Negative is slower with no overshoot; positive overshoots.

## Links

- Docs and full API: README.md in this package, or https://github.com/klaudestudio/springs
- Playground: https://kit.klaude.studio/springs
- Author: Klaude Studio (https://x.com/briedbotato)
