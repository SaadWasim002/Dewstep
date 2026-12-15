import { test } from "node:test";
import assert from "node:assert/strict";
import {
  week,
  weekday,
  addDays,
  localTime,
  localDay,
} from "../src/domain/calendar";
import {
  agenda,
  insert,
  emptyPlan,
  revise,
  toggle,
  gaps,
  totalWater,
  suggestions,
  type Rule,
  type Slot,
} from "../src/domain/planner";
import { reminders, diffAlerts } from "../src/domain/reminders";

const monday = "2026-12-14";
const base: Rule = {
  id: "a",
  day: monday,
  at: 600,
  duration: 60,
  title: "Studio",
  days: [0, 2],
  lead: 10,
};
const once: Rule = { ...base, days: [] };
const other: Rule = { ...once, id: "b" };
const plan = insert(emptyPlan(), base);
const first = agenda(plan, monday)[0];
const moved: Slot = {
  day: addDays(monday, 1),
  title: "Make-up",
  at: 840,
  duration: 60,
  lead: 10,
};
test("calendar boundaries, Monday first and leap year", () => {
  assert.equal(weekday(monday), 0);
  assert.equal(week("2027-01-01")[0], "2026-12-28");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(localDay(localTime(monday, 0)), monday);
});
test("single, daily and selected weekday schedules", () => {
  assert.deepEqual(
    week(monday).map((d) => agenda(plan, d).length),
    [1, 0, 1, 0, 0, 0, 0],
  );
  const daily = insert(emptyPlan(), { ...base, days: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(agenda(daily, "2027-02-22").length, 1);
  assert.equal(agenda(insert(emptyPlan(), once), "2027-02-22").length, 0);
});
test("far future collision, no artificial planning horizon", () => {
  assert.throws(
    () => insert(plan, { ...other, day: addDays(monday, 7 * 400) }),
    /Overlaps/,
  );
  assert.doesNotThrow(() =>
    insert(plan, { ...other, day: addDays(monday, 1) }),
  );
  assert.throws(
    () => insert(plan, { ...other, day: addDays(monday, 1), days: [2, 4] }),
    /Overlaps/,
  );
});
test("intervals are half-open, untimed tasks do not reserve time", () => {
  for (const at of [540, 660, null])
    assert.doesNotThrow(() => insert(plan, { ...other, at, lead: null }));
  assert.throws(
    () => insert(plan, { ...other, at: null, lead: 10 }),
    /reminder/,
  );
  for (const at of [541, 600, 659])
    assert.throws(() => insert(plan, { ...other, at }), /Overlaps/);
  assert.deepEqual(gaps([base, { ...moved, at: 650 }], 30, 590, 780), [
    { start: 710, end: 780 },
  ]);
});
test("reject invalid dates, names and times", () => {
  for (const invalid of [
    { title: " " },
    { day: "2026-02-30" },
    { duration: 0 },
    { duration: 1.5 },
    { at: 1400 },
    { at: -1 },
    { days: [7] },
    { lead: -10 },
  ]) {
    assert.throws(() => insert(emptyPlan(), { ...base, ...invalid }));
  }
});
test("open times start after now and never spill over to tomorrow", () => {
  assert.deepEqual(suggestions([], monday, 30, localTime(monday, 1242)), [
    { start: 1245, end: 1440 },
  ]);
  assert.deepEqual(suggestions([], monday, 30, localTime(monday, 1430)), []);
  assert.equal(
    suggestions([], addDays(monday, 1), 30, localTime(monday, 1430))[0].start,
    480,
  );
});
test("overlap detection matches calendar expansion across weekly combinations", () => {
  for (let a = 1; a < 128; a += 3) {
    const days = (n: number) =>
      [0, 1, 2, 3, 4, 5, 6].filter((bit) => n & (1 << bit));
    const p = insert(emptyPlan(), { ...base, days: days(a) });
    for (let b = 1; b < 128; b += 7) {
      const candidate = {
        ...other,
        days: days(b),
        day: addDays(monday, b % 6),
        through: addDays(monday, 5 + (b % 10)),
      };
      const q = insert(emptyPlan(), candidate);
      const clash = Array.from({ length: 15 }, (_, i) =>
        addDays(monday, i),
      ).some((d) => agenda(p, d).length && agenda(q, d).length);
      if (clash) assert.throws(() => insert(p, candidate), /Overlaps/);
      else assert.doesNotThrow(() => insert(p, candidate));
    }
  }
});
test("move one occurrence while retaining its identity and completion", () => {
  const p = revise(toggle(plan, first.key, monday), first, moved, "once");
  assert.equal(agenda(p, monday).length, 0);
  assert.equal(agenda(p, moved.day)[0].key, first.key);
  assert.equal(agenda(p, moved.day)[0].done, true);
  assert.equal(agenda(p, addDays(monday, 7))[0].done, false);
  assert.doesNotThrow(() => insert(p, other));
  assert.throws(() => insert(p, { ...other, ...moved }), /Overlaps/);
  assert.throws(() => insert(p, { ...other, days: [0] }), /Overlaps/);
});
test("changes on a series respect cancellation and edits across split dates", () => {
  const d2 = addDays(monday, 2),
    d7 = addDays(monday, 7);
  let p = revise(plan, first, moved, "once");
  p = revise(p, agenda(p, d7)[0], null, "once");
  p = revise(p, agenda(p, d2)[0], { ...moved, day: d2 }, "future");
  assert.equal(agenda(p, d2)[0].at, 840);
  assert.equal(agenda(p, moved.day)[0].title, "Make-up");
  assert.equal(agenda(p, d7).length, 0);
  assert.equal(agenda(p, addDays(monday, 9))[0].at, 840);
  p = revise(p, agenda(p, d2)[0], null, "future");
  assert.equal(agenda(p, addDays(monday, 9)).length, 0);
  assert.equal(agenda(p, moved.day).length, 1);
});
test("cannot overlap the next occurrence or change date of an entire series", () => {
  assert.throws(
    () =>
      revise(
        plan,
        first,
        { ...moved, day: addDays(monday, 2), at: 600 },
        "once",
      ),
    /Overlaps/,
  );
  assert.throws(() => revise(plan, first, moved, "future"), /date/);
});
test("a moved single task keeps the original completion day", () => {
  const p = toggle(insert(emptyPlan(), once), first.key, monday);
  const q = revise(p, agenda(p, monday)[0], moved, "once");
  assert.deepEqual(Object.values(q.done), [monday]);
  assert.equal(agenda(q, moved.day)[0].done, true);
  assert.deepEqual(revise(q, agenda(q, moved.day)[0], null, "once").done, {});
});
test("alerts include distant one-offs and offsets across midnight", () => {
  const due = addDays(monday, 160);
  const p = insert(emptyPlan(), { ...once, day: due, at: 5 });
  assert.equal(
    reminders(p, localTime(monday, 0))[0].time,
    +localTime(addDays(due, -1), 1435),
  );
});
test("replacement and completion remove obsolete alerts without touching others", () => {
  const now = localTime(monday, 360);
  const before = reminders(plan, now);
  const after = reminders(revise(plan, first, moved, "once"), now);
  assert.deepEqual(diffAlerts(before, before), { remove: [], add: [] });
  const diff = diffAlerts([...before, { ...before[0], id: "foreign" }], after);
  assert.equal(diff.remove.length, 1);
  assert.equal(diff.add[0].time, +localTime(moved.day, 830));
  assert.equal(
    diffAlerts(before, reminders(toggle(plan, first.key, monday), now)).remove
      .length,
    1,
  );
});
test("hydration respects waking hours, pause, local day reset and undo", () => {
  const p = emptyPlan(),
    now = localTime(monday, 300);
  p.water = { size: 250, target: 250, from: 540, until: 700, interval: 60 };
  const a = reminders(p, now);
  assert.equal(a.length, 48);
  assert.deepEqual(
    a.slice(0, 4).map((n) => n.time),
    [540, 600, 660, 1440 + 540].map((m) => +localTime(monday, m)),
  );
  p.water.paused = monday;
  assert.equal(reminders(p, now)[0].time, a[3].time);
  delete p.water.paused;
  p.drinks.push({ ml: 250, day: monday, time: +now });
  assert.equal(reminders(p, now)[0].time, a[3].time);
  assert.equal(totalWater(p, addDays(monday, 1)), 0);
  p.drinks.pop();
  assert.deepEqual(reminders(p, now), a);
});
test("simultaneous alerts grouped and past times skipped", () => {
  const p = insert(emptyPlan(), { ...once, lead: 0 });
  p.water = { ...p.water, from: 600, until: 660, interval: 60 };
  assert.match(reminders(p, localTime(monday, 599))[0].body, /Studio.*Water/);
  assert.equal(
    reminders(p, localTime(monday, 600))[0].time,
    +localTime(addDays(monday, 1), 600),
  );
});
test("DST spring gap and autumn fold keep one alert per day", () => {
  const zone = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    assert.equal(localTime("2026-03-08", 150).getHours(), 3);
    assert.equal(
      localTime("2026-11-01", 90).toISOString(),
      "2026-11-01T05:30:00.000Z",
    );
    const p = insert(emptyPlan(), {
      ...base,
      day: "2026-03-07",
      days: [0, 1, 2, 3, 4, 5, 6],
    });
    const a = reminders(p, localTime("2026-03-07", 0));
    assert.equal(a[1].time - a[0].time, 23 * 3600000);
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
