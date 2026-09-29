import type { GlobalSetupContext } from "vitest/node";
import { startSeededPostgres } from "./pg-container.js";

/** One database for the whole contract suite; fixtures are generated from it. */
export default async function setup({ provide }: GlobalSetupContext) {
  const { url, stop } = await startSeededPostgres();
  provide("databaseUrl", url);
  return () => stop();
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
