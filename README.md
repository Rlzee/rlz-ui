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

## Publishing the CLI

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
