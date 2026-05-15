import type { LiveSession } from "../types";

/**
 * Expand a session seed into concrete occurrence start-dates within a window.
 * Returns an array of Date objects (UTC) for each occurrence's start.
 */
export function expandOccurrences(session: LiveSession, windowStart: Date, windowEnd: Date): Date[] {
  const seed = new Date(session.starts_at);
  const r = session.recurrence ?? { kind: "none" };
  const out: Date[] = [];

  const push = (d: Date) => {
    if (d >= windowStart && d <= windowEnd) out.push(d);
  };

  if (r.kind === "none") {
    push(seed);
    return out;
  }

  const cap = 200; // safety
  if (r.kind === "weekly") {
    const days = (r.days && r.days.length ? r.days : [seed.getUTCDay()]);
    const until = r.until ? new Date(r.until + "T23:59:59Z") : new Date(windowEnd.getTime());
    let cursor = new Date(seed);
    let count = 0;
    while (cursor <= until && cursor <= windowEnd && count < cap) {
      // emit any matching weekday on/after this week starting from seed
      for (let i = 0; i < 7; i++) {
        const d = new Date(cursor);
        d.setUTCDate(cursor.getUTCDate() + i);
        if (d < seed) continue;
        if (d > until || d > windowEnd) break;
        if (days.includes(d.getUTCDay())) push(d);
        count++;
        if (count >= cap) break;
      }
      cursor.setUTCDate(cursor.getUTCDate() + 7);
    }
    return out;
  }

  if (r.kind === "count") {
    const n = Math.min(r.occurrences ?? 1, cap);
    for (let i = 0; i < n; i++) {
      const d = new Date(seed);
      d.setUTCDate(seed.getUTCDate() + i * 7); // default weekly cadence
      push(d);
    }
  }
  return out;
}
