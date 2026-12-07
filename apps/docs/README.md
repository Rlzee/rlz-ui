# rlz-ui-docs-test

This is a Next.js application generated with
[Create Fumadocs](https://github.com/fuma-nama/fumadocs).

Run development server:

```bash
npm run dev
# or
pnpm dev
# or
yarn dev
```

Open http://localhost:3000 with your browser to see the result.

## Performance checks

See [PERFORMANCE.md](./PERFORMANCE.md) for the changes, measured checkpoints and
validation results.

Measure a **production build**, separately from the development server. On a
memory-constrained machine, run the build and browser tests sequentially.

```bash
pnpm build
pnpm start --port 3100
```

In another terminal, set `RLZ_PREVIEW_URL=http://localhost:3100`, then run:

```bash
pnpm perf:measure
pnpm test:perf:browser
pnpm exec tsx --test --test-concurrency=1 "app/(creator)/preset/tests/*.test.ts"
```

PowerShell environment syntax: `$env:RLZ_PREVIEW_URL = 'http://localhost:3100'`.
`RLZ_PERF_RUNS` controls samples per route (default: 3).
`RLZ_PERF_CPU=4` simulates a slower CPU; use the same setting for comparisons.
The measurement script uses isolated browser storage and reports JSON lines for
the homepage, Button docs and Creator, including iframe costs, FCP/LCP, long
tasks, blocking time and decoded script/CSS sizes. These lab measurements are
not field INP or Lighthouse scores. Compare medians on the same machine/build
mode; do not compare a cold dev compilation with production.

The regression checks cover deferred history serialization, hidden review
panels, source cache eviction/invalidation, granular subscriptions and the CSS
worker. The full registry render test also validates lazy preview dependencies.
Source caches are bounded and deduplicate concurrent identical compilations;
development cache hits validate the timestamps of their UI source files.
The CSS worker is bundled into a static JavaScript endpoint at build time:
this also works with Next 16 Turbopack, which otherwise copies worker `.ts`
URLs without compiling their imports.

If Turbopack cannot download Google Fonts despite network access working in
Node, try `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` for the build.
On low-memory machines, `CIRCLE_NODE_TOTAL=2` also limits Next's build workers.

## Explore

In the project, you can see:

- `lib/source.ts`: Code for content source adapter, [`loader()`](https://fumadocs.dev/docs/headless/source-api) provides the interface to access your content.
- `lib/layout.shared.tsx`: Shared options for layouts, optional but preferred to keep.

| Route                     | Description                                            |
| ------------------------- | ------------------------------------------------------ |
| `app/(home)`              | The route group for your landing page and other pages. |
| `app/docs`                | The documentation layout and pages.                    |
| `app/api/search/route.ts` | The Route Handler for search.                          |

### Fumadocs MDX

A `source.config.ts` config file has been included, you can customise different options like frontmatter schema.

Read the [Introduction](https://fumadocs.dev/docs/mdx) for further details.

## Learn More

To learn more about Next.js and Fumadocs, take a look at the following
resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js
  features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [Fumadocs](https://fumadocs.dev) - learn about Fumadocs
