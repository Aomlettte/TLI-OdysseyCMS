import { describe, expect, it } from "vitest";
import { formatForDisplay, fromLocalInput, toLocalInput } from "@/server/time";

/**
 * The bug these exist for: `<input type="datetime-local">` sends a string with
 * no timezone. Reading it with `new Date()` used the server's zone, so the same
 * form produced 15:37 on a laptop in Bangkok and 22:37 in a UTC container.
 */

describe("publish time", () => {
  it("reads what the editor typed as Bangkok time, not the server's", () => {
    const instant = fromLocalInput("2026-09-24T15:37", "Asia/Bangkok");
    // 15:37 in Bangkok is 08:37 UTC — that is what belongs in the database.
    expect(instant?.toISOString()).toBe("2026-09-24T08:37:00.000Z");
  });

  it("does not change answer with the server's own timezone", () => {
    const previous = process.env["TZ"];
    const readings = new Set<string>();
    for (const tz of ["UTC", "Asia/Bangkok", "America/New_York", "Pacific/Auckland"]) {
      process.env["TZ"] = tz;
      readings.add(fromLocalInput("2026-09-24T15:37", "Asia/Bangkok")!.toISOString());
    }
    if (previous === undefined) delete process.env["TZ"];
    else process.env["TZ"] = previous;

    expect([...readings]).toEqual(["2026-09-24T08:37:00.000Z"]);
  });

  it("puts the same value back into the form it came out of", () => {
    for (const typed of ["2026-09-24T15:37", "2026-01-01T00:00", "2026-12-31T23:59"]) {
      expect(toLocalInput(fromLocalInput(typed)!)).toBe(typed);
    }
  });

  it("round trips through a zone that has daylight saving", () => {
    // Bangkok has none, but SITE_TIMEZONE is configurable, so the two-pass
    // offset settle has to hold either side of a change.
    for (const typed of ["2026-03-29T00:30", "2026-03-29T03:30", "2026-10-25T02:30"]) {
      const instant = fromLocalInput(typed, "Europe/London")!;
      expect(toLocalInput(instant, "Europe/London")).toBe(typed);
    }
  });

  it("moves a wall-clock time that does not exist forward, rather than failing", () => {
    // London jumps 01:00 -> 02:00 on 2026-03-29, so 01:30 never happens.
    const instant = fromLocalInput("2026-03-29T01:30", "Europe/London")!;
    expect(toLocalInput(instant, "Europe/London")).toBe("2026-03-29T02:30");
  });

  it("refuses something that is not a date", () => {
    expect(fromLocalInput("")).toBeNull();
    expect(fromLocalInput("ไม่ใช่วันที่")).toBeNull();
    expect(fromLocalInput("2026-09-24")).toBeNull();
  });

  it("shows the list the same clock the form edits", () => {
    const instant = fromLocalInput("2026-09-24T15:37")!;
    expect(formatForDisplay(instant)).toContain("15:37");
  });
});
