# Changelog

## 0.1.0

First release.

- `spring({ duration, bounce })`, `spring({ response, dampingRatio })` and `spring({ stiffness, damping, mass })`, matched to SwiftUI's `Spring` to machine precision.
- The `smooth`, `snappy` and `bouncy` presets, plus `smoothSpring`, `snappySpring` and `bouncySpring` for custom `duration` and `extraBounce`.
- Outputs: CSS `linear()` easing (`easing` and `css`), Web Animations `timing`, a Motion transition (`motion`), and `value()` and `velocity()` with an optional starting velocity.
- `springs.css` with `--spring-smooth`, `--spring-snappy` and `--spring-bouncy` (and their durations).
