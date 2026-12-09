import type { Schedule } from "../../../packages/recurring/index.ts";

type RecurringListSort =
  "name" | "due" | "amount_desc" | "amount_asc" | "category";

const addDay = (date: string) => {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const dayCount = (from: string, to: string) =>
  Math.round(
    (Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) /
      86400000,
  );
const monthEndDay = (date: string) => {
  const y = Number(date.slice(0, 4)),
    m = Number(date.slice(5, 7));
  return new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
};

/** Use the same UTC schedule anchors as the calendar, without loading schema validation into the client. */
export function nextRecurringDate(
  schedule: Schedule,
  today: string,
): string | null {
  if (!schedule.active || (schedule.end_date && schedule.end_date < today))
    return null;
  const from = schedule.start_date > today ? schedule.start_date : today;
  let date = from;
  for (let i = 0; i < 370; i++, date = addDay(date)) {
    if (schedule.end_date && date > schedule.end_date) break;
    const delta = dayCount(schedule.start_date, date);
    const monthDelta =
      (Number(date.slice(0, 4)) - Number(schedule.start_date.slice(0, 4))) *
        12 +
      Number(date.slice(5, 7)) -
      Number(schedule.start_date.slice(5, 7));
    const matches =
      schedule.frequency === "once"
        ? date === schedule.start_date
        : schedule.frequency === "weekly"
          ? delta % 7 === 0
          : schedule.frequency === "biweekly"
            ? delta % 14 === 0
            : schedule.frequency === "yearly"
              ? date.slice(5, 7) === schedule.start_date.slice(5, 7) &&
                Number(date.slice(8)) ===
                  Math.min(
                    Number(schedule.start_date.slice(8)),
                    monthEndDay(date),
                  )
              : (schedule.frequency !== "quarterly" || monthDelta % 3 === 0) &&
                schedule.days.some(
                  (d) =>
                    Number(date.slice(8)) === Math.min(d, monthEndDay(date)),
                );
    if (matches) return date;
  }
  return null;
}

export function recurringList(
  schedules: Schedule[],
  today: string,
  search: string,
  kind: string,
  sort: RecurringListSort,
  categoryName: (id: string) => string,
): Schedule[] {
  const term = search.trim().toLocaleLowerCase();
  const due = (r: Schedule) => nextRecurringDate(r, today) || "9999-12-31";
  const text = (a: string, b: string) =>
    a.localeCompare(b, undefined, { sensitivity: "base" });
  return schedules
    .filter(
      (r) =>
        (!term || r.name.toLocaleLowerCase().includes(term)) &&
        (!kind || r.kind === kind),
    )
    .sort((a, b) => {
      const primary =
        sort === "due"
          ? text(due(a), due(b))
          : sort === "amount_desc"
            ? b.amount - a.amount
            : sort === "amount_asc"
              ? a.amount - b.amount
              : sort === "category"
                ? text(categoryName(a.category_id), categoryName(b.category_id))
                : text(a.name, b.name);
      return primary || text(a.name, b.name) || text(a.id, b.id);
    });
}

/** Show the selected owner once, including names imported with an owner suffix. */
export function scheduleDisplayName(schedule: Pick<Schedule, "name" | "owner">): string {
  if (!schedule.owner) return schedule.name;
  return `${schedule.name.replace(/\s+\((Alex|Laura)\)$/i, "")} (${schedule.owner})`;
}
