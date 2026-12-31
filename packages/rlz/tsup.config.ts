import { defineConfig } from "tsup"

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts"],
  format: ["esm"],
  sourcemap: true,
  minify: true,
  target: "esnext",
  outDir: "dist",
  treeshake: true,
  // Internal workspace packages are not published to npm; embed only these
  // exact packages so the CLI has no runtime dependency on them. External
  // packages remain external so their native/dynamic behavior and versions
  // stay controlled by the consumer's package manager.
  noExternal: [
    "@rlzee/fonts",
    "@rlzee/preset-transform",
    "@rlzee/registry",
  ],
})
