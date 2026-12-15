// Writes dist/springs.css: custom properties for the presets.
import { writeFileSync } from "node:fs";
import { smooth, snappy, bouncy } from "../dist/index.js";
const block = Object.entries({ smooth, snappy, bouncy })
  .map(([n, s]) => `  --spring-${n}: ${s.easing};\n  --spring-${n}-duration: ${s.settlingDuration}s;`)
  .join("\n");
writeFileSync("dist/springs.css", `/* @klaudestudio/springs: SwiftUI's .smooth, .snappy and .bouncy as CSS easings. */\n:root {\n${block}\n}\n`);
