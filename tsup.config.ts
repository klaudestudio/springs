import { defineConfig } from "tsup";
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  // terser, not esbuild: esbuild drops the /* @__PURE__ */ marks that let bundlers drop unused presets
  minify: "terser",
  terserOptions: { format: { preserve_annotations: true }, compress: { passes: 2 } },
  treeshake: true,
  target: "es2022",
});
