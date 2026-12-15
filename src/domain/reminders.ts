import { addDays, clock, localDay, localTime } from "./calendar";
import { agenda, totalWater, type Plan } from "./planner";

export type Alert = { id: string; time: number; title: string; body: string };
export function reminders(p: Plan, now: Date, capacity = 48) {
  const today = localDay(now);
  const alerts: Alert[] = [];
  const dates = new Set<string>();
  // Include distant one-offs and first weeks even outside the rolling window.
  for (let n = 0; n < 31; n++) dates.add(addDays(today, n));
  for (const r of p.rules) {
    if (r.day > today && r.lead !== null)
      for (let i = 0; i < (r.days.length ? 7 : 1); i++)
        dates.add(addDays(r.day, i));
  }
  for (const slot of Object.values(p.changes))
    if (slot && slot.day > today) dates.add(slot.day);
  for (const day of dates) {
    for (const item of agenda(p, day)) {
      if (item.done || item.lead === null || item.at === null) continue;
      const time = +localTime(day, item.at) - item.lead * 60000;
      if (time > +now)
        alerts.push({
          id: "dewstep.task." + item.key,
          time,
          title: item.title,
          body: "Starts at " + clock(item.at),
        });
    }
    const w = p.water;
    if (
      w.interval >= 1 &&
      day <= addDays(today, 30) &&
      w.paused !== day &&
      totalWater(p, day) < w.target
    ) {
      for (let t = w.from; t < w.until; t += w.interval) {
        const time = +localTime(day, t);
        if (time > +now)
          alerts.push({
            id: "dewstep.water." + day + "." + t,
            time,
            title: "Water break",
            body: "Take a moment for a drink.",
          });
      }
    }
  }
  alerts.sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
  const grouped: Alert[] = [];
  for (const a of alerts) {
    const previous = grouped[grouped.length - 1];
    if (previous?.time === a.time) {
      previous.body =
        previous.title === "Dewstep reminders"
          ? previous.body + " · " + a.title
          : previous.title + " · " + a.title;
      previous.title = "Dewstep reminders";
    } else grouped.push(a);
  }
  return grouped.slice(0, capacity);
}
export type Registration = {
  id: string;
  time: number;
  title: string;
  body: string;
};
export function diffAlerts(current: Registration[], desired: Alert[]) {
  const same = (a: Alert, b: Alert) =>
    a.id === b.id &&
    a.time === b.time &&
    a.title === b.title &&
    a.body === b.body;
  return {
    remove: current.filter(
      (a) => a.id.startsWith("dewstep.") && !desired.some((b) => same(a, b)),
    ),
    add: desired.filter((a) => !current.some((b) => same(a, b))),
  };
}
