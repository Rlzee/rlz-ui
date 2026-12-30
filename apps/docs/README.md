# rlz-ui docs

Documentation site and visual Creator for rlz-ui, built with
[Next.js](https://nextjs.org) and [Fumadocs](https://fumadocs.dev).

## Development

From the repository root, install dependencies and build the workspace packages
first if you haven't already:

```bash
pnpm install
pnpm build
```

Then start the docs app:

```bash
pnpm --filter docs dev
```

Open http://localhost:3000.

## Structure

- `app/(app)` — documentation layout, landing page and MDX docs pages (`/`, `/docs/*`).
- `app/(creator)` — the visual Creator and preset workspace.
- `app/api/search` — search route handler.
- `content/docs` — MDX documentation content.
- `components` — site components, including the homepage preset showcase.
- `lib` — docs source adapter, navigation, presets and shared configuration.

## Checks

```bash
pnpm --filter docs lint
pnpm --filter docs check-types
pnpm --filter docs test:preset
```

Browser tests are available via the `*.browser.ts` tests under `app/` and
`tests/`.

## Performance checks

Measure a **production build**, separately from the development server. On a
memory-constrained machine, run the build and browser tests sequentially.

```bash
pnpm --filter docs build
pnpm --filter docs start --port 3100
```

In another terminal, set `RLZ_PREVIEW_URL=http://localhost:3100`, then run:

```bash
pnpm --filter docs perf:measure
pnpm --filter docs test:perf:browser
pnpm --filter docs exec tsx --test --test-concurrency=1 "app/(creator)/preset/tests/*.test.ts"
```

PowerShell environment syntax: `$env:RLZ_PREVIEW_URL = 'http://localhost:3100'`.
`RLZ_PERF_RUNS` controls samples per route (default: 3).
`RLZ_PERF_CPU=4` simulates a slower CPU; use the same setting for comparisons.

The measurement script uses isolated browser storage and reports JSON lines for
the homepage, Button docs and Creator, including iframe costs, FCP/LCP, long
tasks, blocking time and decoded script/CSS sizes. These lab measurements are
not field INP or Lighthouse scores. Compare medians on the same machine/build
mode; do not compare a cold dev compilation with production.

If Turbopack cannot download Google Fonts despite network access working in
Node, try `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` for the build.
On low-memory machines, `CIRCLE_NODE_TOTAL=2` also limits Next's build workers.

## Fumadocs MDX

`source.config.ts` configures the MDX pipeline. Fumadocs provides the
[source API](https://fumadocs.dev/docs/headless/source-api) used by
`lib/source.ts`. See the [Fumadocs docs](https://fumadocs.dev/docs/mdx) for
configuration options.
