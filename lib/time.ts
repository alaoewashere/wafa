type ReportEvent = {
  id?: string;
  reference_id?: string | null;
  created_at: string;
  kind: string;
};
export function qualifyingEvents(events: ReportEvent[]) {
  const undone = new Set(
    events.filter((e) => e.kind === "undo").map((e) => e.reference_id),
  );
  return events.filter(
    (e) =>
      ["stamp", "override"].includes(e.kind) && (!e.id || !undone.has(e.id)),
  );
}
export const dayKey = (date: Date | string, zone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
export function weekCounts(
  events: ReportEvent[],
  zone: string,
  now = new Date(),
) {
  const today = dayKey(now, zone);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - 6 + i);
    const day = d.toISOString().slice(0, 10);
    return {
      day,
      count: qualifyingEvents(events).filter(
        (e) =>
          ["stamp", "override"].includes(e.kind) &&
          dayKey(e.created_at, zone) === day,
      ).length,
    };
  });
}
export const displayTime = (s: string, zone: string, locale = "ar") =>
  new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(s));
