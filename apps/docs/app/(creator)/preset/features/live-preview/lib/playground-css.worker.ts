import { createPlaygroundCompiler, type TailwindSources } from "./playground-tailwind";

const compile = createPlaygroundCompiler();
let sources: TailwindSources | undefined;
let queue = Promise.resolve();

self.onmessage = (event: MessageEvent<{
  id: number;
  sources?: TailwindSources;
  theme: string;
  candidates: string[];
}>) => {
  const request = event.data;
  queue = queue.then(async () => {
    try {
      sources = request.sources ?? sources;
      if (!sources) throw new Error("Missing preview stylesheet sources.");
      const css = await compile(sources, request.theme, request.candidates);
      self.postMessage({ id: request.id, css });
    } catch (error) {
      self.postMessage({
        id: request.id,
        error: error instanceof Error ? error.message : "Unable to build preview CSS.",
      });
    }
  });
};
