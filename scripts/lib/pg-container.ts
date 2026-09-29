import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

function freePort(): Promise<number> {
  return new Promise((ok) => {
    const server = createServer();
    server.listen(0, () => {
      const port = (server.address() as { port: number }).port;
      server.close(() => ok(port));
    });
  });
}

/**
 * A disposable PostgreSQL 16 loaded with schema.sql + seed.sql.
 *
 * Tests run against the real thing — the visibility rules, triggers and
 * constraints they depend on live in the database, so a mock would only prove
 * the mock works.
 */
export async function startSeededPostgres(): Promise<{ url: string; stop: () => void }> {
  const port = await freePort();
  const name = `odyssey-vitest-${port}`;

  execFileSync("docker", [
    "run", "-d", "--rm", "--name", name,
    "-e", "POSTGRES_PASSWORD=dev", "-e", "POSTGRES_DB=odyssey",
    "-p", `${port}:5432`, "postgres:16",
  ], { stdio: "pipe" });

  const stop = () => spawnSync("docker", ["rm", "-f", name], { stdio: "ignore" });

  try {
    // The image runs a temporary server for its init scripts and then restarts
    // it, so a single successful check can be the server on its way down.
    // Two consecutive successful queries mean the real one is up.
    let streak = 0;
    for (let i = 0; ; i++) {
      const ready = spawnSync("docker", ["exec", name, "psql", "-U", "postgres", "-d", "odyssey", "-tAc", "SELECT 1"], { stdio: "ignore" });
      streak = ready.status === 0 ? streak + 1 : 0;
      if (streak >= 2) break;
      if (i >= 240) throw new Error("postgres never became ready");
      await new Promise((r) => setTimeout(r, 500));
    }

    for (const file of ["schema.sql", "seed.sql"]) {
      const sql = readFileSync(resolve(ROOT, "data-model", file), "utf8");
      const run = spawnSync(
        "docker",
        ["exec", "-i", name, "psql", "-q", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "odyssey"],
        { input: sql, encoding: "utf8" },
      );
      if (run.status !== 0) throw new Error(`${file} failed: ${run.stderr}`);
    }
  } catch (error) {
    stop();
    throw error;
  }

  return { url: `postgres://postgres:dev@127.0.0.1:${port}/odyssey`, stop };
}
