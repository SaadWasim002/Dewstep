import { addDays, clock, weekday, localDay, type Day } from "./calendar";

export type Slot = {
  title: string;
  day: Day;
  at: number | null;
  duration: number;
  lead: number | null;
  goal?: string;
};
export type Rule = Slot & {
  id: string;
  // Monday = 0. An empty set means this date only.
  days: number[];
  through?: Day;
};
export type Occurrence = Slot & {
  key: string;
  origin: Day;
  rule: Rule;
  done: boolean;
};
export type Plan = {
  rules: Rule[];
  changes: Record<string, Slot | null>;
  done: Record<string, Day>;
  goals: { id: string; title: string }[];
  drinks: { day: Day; ml: number; time: number }[];
  water: {
    target: number;
    size: number;
    interval: number;
    from: number;
    until: number;
    paused?: Day;
  };
};
export const emptyPlan = (): Plan => ({
  rules: [],
  changes: {},
  done: {},
  goals: [],
  drinks: [],
  water: { target: 2000, size: 250, interval: 0, from: 540, until: 1200 },
});
const keyOf = (id: string, day: Day) => id + "@" + day;
const last = (r: Rule) => (r.days.length ? (r.through ?? "9999-12-31") : r.day);
const includes = (r: Rule, d: Day) =>
  r.day <= d && last(r) >= d && (!r.days.length || r.days.includes(weekday(d)));
export function agenda(p: Plan, day: Day): Occurrence[] {
  const out: Occurrence[] = [];
  for (const rule of p.rules) {
    const key = keyOf(rule.id, day);
    if (includes(rule, day) && !(key in p.changes))
      out.push({ ...rule, day, key, origin: day, rule, done: !!p.done[key] });
  }
  for (const [key, slot] of Object.entries(p.changes)) {
    if (slot?.day !== day) continue;
    const [id, origin] = key.split("@");
    const rule = p.rules.find((r) => r.id === id && includes(r, origin));
    if (rule) out.push({ ...slot, key, origin, rule, done: !!p.done[key] });
  }
  return out.sort(
    (a, b) => (a.at ?? 1440) - (b.at ?? 1440) || a.title.localeCompare(b.title),
  );
}
export function toggle(p: Plan, key: string, day: Day) {
  const done = { ...p.done };
  if (done[key]) delete done[key];
  else done[key] = day;
  return { ...p, done };
}
export const totalWater = (p: Plan, day: Day) =>
  p.drinks.reduce((n, x) => n + (x.day === day ? x.ml : 0), 0);
export function gaps(slots: Slot[], length: number, from = 480, until = 1260) {
  const free: { start: number; end: number }[] = [];
  let cursor = from;
  for (const s of [...slots].sort((a, b) => (a.at ?? 1440) - (b.at ?? 1440))) {
    if (s.at === null || s.at >= until) continue;
    if (s.at - cursor >= length) free.push({ start: cursor, end: s.at });
    cursor = Math.max(cursor, s.at + s.duration);
  }
  if (until - cursor >= length) free.push({ start: cursor, end: until });
  return free;
}

// Prefer waking hours. Keep late slots available when today's daytime is full.
export function suggestions(
  slots: Slot[],
  day: Day,
  length: number,
  now: Date,
) {
  const start =
    day === localDay(now)
      ? Math.max(
          480,
          Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15,
        )
      : 480;
  const preferred = gaps(slots, length, start, 1260);
  return preferred.length ? preferred : gaps(slots, length, start, 1440);
}

// Compare weekly patterns exactly. Start at the later boundary, then jump
// seven days only when a specific occurrence has been cancelled or moved.
function conflict(p: Plan, candidate: Rule, other: Rule) {
  if (
    candidate.at === null ||
    other.at === null ||
    candidate.at + candidate.duration <= other.at ||
    other.at + other.duration <= candidate.at
  )
    return;
  const start = candidate.day > other.day ? candidate.day : other.day;
  const stop = last(candidate) < last(other) ? last(candidate) : last(other);
  for (let i = 0; i < 7; i++) {
    let day = addDays(start, i);
    if (day > stop) return;
    if (!includes(candidate, day) || !includes(other, day)) continue;
    while (day <= stop) {
      if (
        !(keyOf(candidate.id, day) in p.changes) &&
        !(keyOf(other.id, day) in p.changes)
      )
        return day;
      day = addDays(day, 7);
    }
  }
}
function validate(p: Plan, r: Rule) {
  if (!r.title.trim()) throw Error("Give this task a name.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.day) || addDays(r.day, 0) !== r.day)
    throw Error("Choose a valid date.");
  if (!Number.isInteger(r.duration) || r.duration < 1 || r.duration > 1440)
    throw Error("Choose a duration from 1 to 1440 minutes.");
  if (
    r.at !== null &&
    (!Number.isInteger(r.at) || r.at < 0 || r.at + r.duration > 1440)
  )
    throw Error("Choose a time that finishes by midnight.");
  if (
    r.lead !== null &&
    (r.at === null || !Number.isInteger(r.lead) || r.lead < 0 || r.lead > 1440)
  )
    throw Error("Choose a valid reminder time.");
  if (r.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6))
    throw Error("Choose valid weekdays.");
  if (r.goal && r.days.length) throw Error("Link individual tasks to goals.");
  if (r.at === null) return;
  const exceptions = Object.entries(p.changes).flatMap(([key, value]) =>
    value ? [{ ...value, id: key, days: [] }] : [],
  );
  for (const other of [...p.rules, ...exceptions]) {
    if (r === other) continue;
    const d = conflict(p, r, other);
    if (d)
      throw Error(
        "Overlaps “" +
          other.title +
          "” at " +
          clock(other.at!) +
          " on " +
          d +
          ". Choose a free time.",
      );
  }
}
export function insert(p: Plan, rule: Rule): Plan {
  if (p.rules.some((r) => r.id === rule.id)) throw Error("Duplicate task ID.");
  validate(p, rule);
  return { ...p, rules: [...p.rules, rule] };
}

export type Scope = "once" | "future";
// Split on the original date. An earlier exception remains owned by its
// original rule even when its displayed date is later than the split.
export function revise(
  p: Plan,
  item: Occurrence,
  slot: Slot | null,
  scope: Scope,
): Plan {
  const { rule, origin, key } = item;
  const changes = { ...p.changes },
    done = { ...p.done };
  const rules = p.rules.filter((r) => r !== rule);
  if (rules.length === p.rules.length)
    throw Error("This task changed. Reopen it to edit.");
  if (!rule.days.length) {
    if (!slot) delete done[key];
    else if (done[key] && slot.day !== origin) {
      done[keyOf(rule.id, slot.day)] = done[key];
      delete done[key];
    }
    const base = { ...p, done, rules };
    return slot ? insert(base, { ...slot, id: rule.id, days: [] }) : base;
  }
  if (scope === "once") {
    changes[key] = slot;
    if (!slot) delete done[key];
    const next = { ...p, changes, done };
    if (slot) {
      // A replacement is a concrete event, never a second repeat rule.
      validate(
        { ...p, changes: { ...p.changes, [key]: null } },
        { ...slot, id: key, days: [] },
      );
    }
    return next;
  }
  if (slot && slot.day !== origin)
    throw Error("Change the date using “Only this one”.");
  if (origin > rule.day) rules.push({ ...rule, through: addDays(origin, -1) });
  delete changes[key];
  if (!slot) {
    const inTail = (k: string) =>
      k.startsWith(rule.id + "@") &&
      k.slice(-10) >= origin &&
      k.slice(-10) <= last(rule);
    for (const k of Object.keys(changes)) if (inTail(k)) delete changes[k];
    for (const k of Object.keys(done)) if (inTail(k)) delete done[k];
    return { ...p, rules, changes, done };
  }
  const updated = { ...rule, ...slot };
  const base = { ...p, rules, changes, done };
  validate(base, updated);
  return { ...base, rules: [...rules, updated] };
}
