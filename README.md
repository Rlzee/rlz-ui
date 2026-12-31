# rlz-ui

rlz-ui combines production-ready React components with a visual Creator to
help you build an interface that matches your product. Start with components
that work out of the box, customize their look, and bring your design into your
project without building a design system from scratch.

Built for React, Next.js and Vite with TypeScript, Tailwind CSS v4 and Base UI.

## Quick start

Add rlz-ui to an existing project that uses TypeScript and Tailwind CSS v4+:

```bash
npx rlz-ui@latest init
npx rlz-ui@latest add button
```

You can also customize your theme and component styles visually in the
Creator, export the preset as JSON, and apply it during initialization:

```bash
npx rlz-ui@latest init --preset ./my-preset.json
```

Browse the documentation (`content/docs` in `apps/docs`) for installation,
presets and the full CLI reference.

## What's inside

This monorepo uses [Turborepo](https://turborepo.com) and [pnpm](https://pnpm.io).

### Apps

- `apps/docs` — Next.js documentation site, component docs, Creator and
  interactive preset showcase.
- `apps/next-test` — Next.js test project for generated components.
- `apps/vite-test` — Vite test project for generated components.

### Packages

- `packages/rlz` — the `rlz-ui` CLI (`init`, `add`, `list`, `info`).
- `packages/registry` — component registry schemas and definitions.
- `packages/ui` — source components, hooks, libs and theme styles used by the
  docs, Creator and registry.
- `packages/preset-transform` — Node-only preset transformations shared by the
  CLI and the Creator source preview.
- `packages/fonts` — Google Fonts metadata used during setup.

## Local development

Requires Node.js 22+ and pnpm.

```bash
pnpm install
pnpm build
pnpm dev
```

Other useful commands:

```bash
pnpm lint
pnpm check-types
pnpm --filter rlz-ui test
pnpm --filter docs test:preset
```

To regenerate the UI registry after changing capability detection or component
sources:

```bash
pnpm --filter @rlzee/ui build:registry
```

## Versioned registry releases

`packages/ui` remains the only source of truth for components, hooks, styles and
registry metadata. Release artifacts are generated from it and published as
immutable GitHub Releases; no component copy is committed or maintained by hand.

Each release tag (`vX.Y.Z`) publishes:

- `registry.json`: a schema version 2 manifest with `version`, `minCliVersion`,
  the release tag and commit SHA, items, presets, styles and a `files` map
  containing the asset name and SHA-256 checksum of every distributable file.
- One flat asset per component, hook, lib and stylesheet (`globals.css` and
  `globals.vite.css`).
- `checksums.sha256`: checksums for the manifest and every file asset.
- `latest.json`: `{ "version": "X.Y.Z", "tag": "vX.Y.Z", "commit": "<sha>" }`,
  attached to the latest stable GitHub Release. The CLI reads it from
  `releases/latest/download/latest.json`, which is the only mutable pointer.

The CLI resolves the version once per command: it reads `latest.json` (unless a
version is pinned), fetches `registry.json` from the immutable tag, validates the
manifest, checks `schemaVersion` and `minCliVersion`, then downloads every file
from that same tag's release assets and verifies each SHA-256. It never downloads
stable resources from `main`, and has no silent fallback.

Users can pin a release instead of following latest:

```bash
npx rlz-ui@latest add button --registry-version 1.0.0
RLZ_REGISTRY_VERSION=1.0.0 npx rlz-ui@latest add button
```

Persist a pin in `rlz.config.json` with `"registryVersion": "1.0.0"`. Every
command that resolves the registry (`init`, `add`, `list` and `info`) honors the
same precedence: `--registry-version`, then `RLZ_REGISTRY_VERSION`, then the
project's `registryVersion`, then `latest.json`. `add` does not modify already
installed files; re-add with `--overwrite` when a deliberate component update is
wanted.

Downloads reject HTTPS-to-HTTP redirects and any redirect outside the initial
host or trusted GitHub release hosts. File installs are staged before replacing
destinations; existing files are backed up and restored (and new files removed)
if a replacement fails. Dependency installation runs only after all files are
prepared and only adds packages. Sequential file renames are not a single atomic
filesystem transaction. If dependency installation fails, dependency manifest
and lock files are restored when possible and no component files are written,
though package-manager side effects such as `node_modules` are not rolled back.
If dependency installation succeeds but a later file replacement fails, added
packages remain installed; only component files are rolled back.

### Publishing a release

1. Make sure the generated development registry is current and commit it:

   ```bash
   pnpm --filter @rlzee/ui build:registry
   ```

2. Create and push a stable SemVer tag:

   ```bash
   git tag v1.2.0
   git push origin v1.2.0
   ```

3. The `Release registry` GitHub Actions workflow runs on tags matching
   `v*.*.*`. It refreshes and verifies `registry.json` against the UI sources,
   builds, lints, typechecks and runs the CLI and Creator preset tests, generates
   the release bundle twice and compares them for reproducibility, verifies the
   checksums, uploads all assets to a draft release, and only then publishes the
   release as `latest`. A failed run never updates the stable `latest.json`.

To inspect a bundle locally:

```bash
pnpm --filter @rlzee/ui build:registry
pnpm release:build -- \
  --version 1.2.0 \
  --commit "$(git rev-parse HEAD)" \
  --min-cli-version "$(node -p "require('./packages/rlz/package.json').version")" \
  --output release
```

Published releases are immutable: never edit or delete assets of an existing
tag, and never point a stable download at `main`. To ship a fix, publish a new
SemVer tag.

### Publishing the CLI

Only `rlz-ui` is published to npm. The internal workspace packages
(`@rlzee/registry`, `@rlzee/fonts`, and `@rlzee/preset-transform`) are private
and are embedded into the CLI bundle at build time. Build from the monorepo
root, then publish only the CLI:

```bash
pnpm --filter rlz-ui... run build
pnpm publish:cli
```

## License

MIT
