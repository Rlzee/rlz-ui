import { existsSync } from "node:fs";
import { chromium } from "playwright";

const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const baseURL = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
const runs = Number(process.env.RLZ_PERF_RUNS ?? 3);
const cpu = Number(process.env.RLZ_PERF_CPU ?? 1);
if (!Number.isInteger(runs) || runs < 1 || runs > 10 || !Number.isFinite(cpu) || cpu < 1) {
  throw new Error("Use 1–10 runs and a CPU slowdown of at least 1.");
}
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
    (process.platform === "win32" && existsSync(edge) ? edge : undefined),
});

try {
  console.log(JSON.stringify({ baseURL, cpu, runs, note: "Use next start, not next dev. Fresh browser context per sample." }));
  for (const route of ["/", "/docs/components/button", "/preset/create"]) {
    for (let run = 1; run <= runs; run++) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      try {
        await context.addInitScript(() => {
          localStorage.setItem("rlz-creator-tour-v1", "seen");
          window.__perf = { longTasks: [], lcp: 0 };
          new PerformanceObserver((list) => {
            window.__perf.longTasks.push(...list.getEntries().map((entry) => entry.duration));
          }).observe({ type: "longtask", buffered: true });
          new PerformanceObserver((list) => {
            window.__perf.lcp = list.getEntries().at(-1)?.startTime ?? 0;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const cdp = await context.newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        const response = await page.goto(new URL(route, baseURL).href, { waitUntil: "load", timeout: 120_000 });
        if (!response?.ok()) throw new Error(`${route}: HTTP ${response?.status()}`);
        if (route === "/preset/create") {
          await page.getByRole("textbox", { name: "Preset name", exact: true }).waitFor();
          await page.frameLocator('iframe[title="Preset playground"]').getByText(
            "Choose a component or a foundation to preview your preset.", { exact: true }
          ).waitFor();
        }
        // A fixed observation window, not a Lighthouse score or field INP.
        await page.waitForTimeout(1500);
        const frames = [];
        for (const frame of page.frames()) {
          frames.push(await frame.evaluate(() => {
            const nav = performance.getEntriesByType("navigation")[0];
            const resources = performance.getEntriesByType("resource");
            const tasks = window.__perf?.longTasks ?? [];
            const sumKB = (items) => Math.round(items.reduce((sum, item) => sum + item.decodedBodySize, 0) / 1024);
            return {
              route: location.pathname,
              ttfbMs: Math.round(nav.responseStart),
              fcpMs: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0),
              lcpMs: Math.round(window.__perf?.lcp ?? 0),
              longTasks: tasks.length,
              maxTaskMs: Math.round(Math.max(0, ...tasks)),
              blockingMs: Math.round(tasks.reduce((sum, duration) => sum + Math.max(0, duration - 50), 0)),
              scriptKB: sumKB(resources.filter((entry) => entry.initiatorType === "script")),
              workerKB: sumKB(resources.filter((entry) => new URL(entry.name).pathname === "/preset/preview/worker")),
              cssKB: sumKB(resources.filter((entry) => new URL(entry.name).pathname.endsWith(".css"))),
              domNodes: document.querySelectorAll("*").length,
            };
          }));
        }
        console.log(JSON.stringify({ route, run, frames, errors }));
        if (errors.length) process.exitCode = 1;
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
