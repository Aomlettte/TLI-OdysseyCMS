/**
 * Dates that mean the same thing wherever the code runs.
 *
 * `<input type="datetime-local">` hands back a naive string — "2026-09-24T15:37"
 * with no zone. Passing that to `new Date()` reads it in the *server's* zone,
 * which is Asia/Bangkok on a laptop and UTC inside the container: the same
 * keystrokes then mean two different instants, and a post scheduled for the
 * afternoon goes live at ten at night.
 *
 * So the zone is stated here instead of inherited. Editors work in one place,
 * and that place is what the form and the list both use.
 */

export const SITE_TIMEZONE = process.env["SITE_TIMEZONE"] ?? "Asia/Bangkok";

const partsOf = (instant: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);

/** How far ahead of UTC the zone is at this instant, in milliseconds. */
function offsetAt(instant: Date, timeZone: string): number {
  const parts = partsOf(instant, timeZone);
  const value = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  const asIfUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );
  return asIfUtc - instant.getTime();
}

/** "2026-09-24T15:37" typed by an editor -> the instant that is in SITE_TIMEZONE. */
export function fromLocalInput(value: string, timeZone = SITE_TIMEZONE): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;

  // Read the wall-clock reading as if it were UTC, then subtract the zone's
  // offset. A second pass settles the case where the guess landed on the other
  // side of a DST change (Bangkok has none, but the zone is configurable).
  const naive = Date.UTC(+year!, +month! - 1, +day!, +hour!, +minute!);
  const firstGuess = new Date(naive - offsetAt(new Date(naive), timeZone));
  const settled = new Date(naive - offsetAt(firstGuess, timeZone));
  return settled;
}

/** The reverse: an instant -> what the form should show, in SITE_TIMEZONE. */
export function toLocalInput(instant: Date, timeZone = SITE_TIMEZONE): string {
  const parts = partsOf(instant, timeZone);
  const value = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}`;
}

/** For reading, not editing: "24 ก.ย. 2569 15:37". */
export function formatForDisplay(instant: Date | string | null, timeZone = SITE_TIMEZONE): string {
  if (!instant) return "—";
  return new Date(instant).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  });
}
