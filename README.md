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
  `releases/latest/download/latest.json`.
- `lifecycle.json`: lifecycle metadata overlay mapping registry versions to
  `active`, `deprecated` or `blocked` status, generated from the root
  `registry-lifecycle.json` configuration. It is the second mutable pointer
  alongside `latest.json`; it is never used to edit old release assets.

The CLI resolves the version once per command: it reads `latest.json` (unless a
version is pinned), fetches `registry.json` from the immutable tag, validates the
manifest, checks `schemaVersion` and `minCliVersion`, fetches the lifecycle
overlay, enforces the effective lifecycle policy, then downloads every file from
that same tag's release assets and verifies each SHA-256. It never downloads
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

### Registry version lifecycle

Every newly generated manifest includes `lifecycle.status`: `active` (default),
`deprecated` or `blocked`. `deprecated` metadata can include `deprecatedAt`,
`sunsetAt`, `recommendedVersion` and `message`; `blocked` metadata can include
`blockedAt`, `recommendedVersion` and `message`. All timestamps must be valid
ISO 8601 timestamps with a timezone and `recommendedVersion` must be valid SemVer;
malformed metadata is rejected rather than treated as active. Legacy manifests
without `lifecycle` remain readable and are treated as active unless the lifecycle
overlay assigns them another status.

The CLI enforces lifecycle status centrally while resolving a registry release, so
`init`, `add`, `list` and `info` behave consistently:

- `active`: normal behavior, no warning.
- `deprecated`: the command continues after printing one warning with the registry
  version, message, recommended version and sunset date when provided.
  `sunsetAt` is informational and does not auto-block a release; maintainers switch
  a version to `blocked` when support must end.
- `blocked`: the command is refused with the version, blocking reason and
  recommended version when provided. `--registry-version`, `RLZ_REGISTRY_VERSION`
  and `registryVersion` cannot bypass a blocked status.

Version pinning precedence is unchanged: `--registry-version`, then
`RLZ_REGISTRY_VERSION`, then `rlz.config.json` `registryVersion`, then latest.
Deprecated pinned versions remain usable with a warning; blocked pinned versions are
rejected. The CLI never silently upgrades a pin or rewrites `rlz.config.json`.
To migrate from a deprecated version, move to the recommended version (or remove
the pin to follow latest), update the CLI with `npx rlz-ui@latest` if needed, and
re-add components with `--overwrite` when you deliberately want new sources.

#### Changing lifecycle status of existing releases

Published GitHub release manifests and file assets stay immutable. Lifecycle status
is managed from source in `registry-lifecycle.json`:

```json
{
  "schemaVersion": 1,
  "versions": {
    "1.0.0": {
      "status": "blocked",
      "blockedAt": "2027-03-01T00:00:00.000Z",
      "message": "This version contains a critical security issue.",
      "recommendedVersion": "1.3.0"
    }
  }
}
```

When a new release is built, the current version's metadata is embedded in its
immutable manifest and the full map is written to `lifecycle.json`. Before a new
release is published, the release workflow replaces the bundle's mutable
`lifecycle.json` with an overlay generated from the current `main` branch. After
the release becomes latest, the workflow synchronizes `lifecycle.json` again from
`main` and verifies that neither `main` nor the latest release moved during the
upload.

To change the status of an already published version without cutting a new
release, edit `registry-lifecycle.json`, commit it, and run or let the
`Update registry lifecycle metadata` workflow publish the updated `lifecycle.json`
asset on the latest GitHub Release (or run `pnpm lifecycle:build` locally to
validate the output). The lifecycle and release workflows share a serialized
distribution concurrency group, and the synchronization script reads the current
`main` commit, rechecks it before and after the upload, and retries until the
uploaded overlay matches the latest release and latest `main`. This prevents an
older configuration from overwriting a newer `blocked` or `deprecated` status.
The overlay takes precedence over the manifest's inline snapshot; old release
manifests and component assets are never modified.

Lifecycle lookups fail closed: an explicit HTTP 404 from the overlay URL means no
overlay has been published yet (inline manifest metadata, or active for legacy
manifests, applies), while network errors, timeouts, non-404 HTTP errors, invalid
JSON or invalid schema abort the command. A blocked version therefore cannot
silently become active because the lookup failed.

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

Published releases are immutable: never edit or delete release manifests or file
assets of an existing tag, and never point a stable download at `main`. To ship a
fix, publish a new SemVer tag. The only mutable release assets are `latest.json`
and `lifecycle.json` on the latest release, which the release and lifecycle
workflows may update without altering immutable release content.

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
