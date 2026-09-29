import { serve } from "@hono/node-server";
import { createContentReader, createViewCounter } from "@odyssey/content-source";
import { createApp } from "./app.js";

const port = Number(process.env["PORT"] ?? 3001);
const reader = createContentReader(process.env);
const views = createViewCounter(process.env);
const app = createApp(reader, views);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(
    `bff listening on http://localhost:${info.port} (CONTENT_SOURCE=${process.env["CONTENT_SOURCE"] ?? "fixture"})`,
  );
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void Promise.allSettled([reader.close?.(), views.close?.()]).finally(() => process.exit(0));
  });
}
