import type { GlobalSetupContext } from "vitest/node";
import { startSeededPostgres } from "./pg-container";

export default async function setup({ provide }: GlobalSetupContext) {
  const { url, stop } = await startSeededPostgres();
  // The server modules read DATABASE_URL, so point them at this container.
  process.env["DATABASE_URL"] = url;
  provide("databaseUrl", url);
  return () => stop();
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
