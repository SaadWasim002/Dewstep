import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

// Capture only fictional data in a fresh browser context. The user's stored
// planner and the standalone build are never modified.
const out = new URL("../docs/screens/", import.meta.url);
const app = new URL("../dist/Dewstep.html", import.meta.url);
await mkdir(out, { recursive: true });
const day = (n) => "2026-12-" + String(n).padStart(2, "0");
const tasks = [
  [11, "Choose projects", 600, 30, "portfolio"],
  [14, "Collect screenshots", 840, 30, "portfolio"],
  [15, "Draft case study", 600, 45, "portfolio"],
  [17, "Publish portfolio", 900, 30, "portfolio"],
  [15, "Morning reading", 480, 20],
  [15, "Send project update", 720, 15],
  [15, "Evening walk", 1050, 30],
  [16, "Outline chapter one", 900, 60, "writing"],
  [18, "Write the opening", 540, 60, "writing"],
];
const rules = tasks.map(([date, title, at, duration, goal], index) => ({
  id: String(index),
  title,
  day: day(date),
  at,
  duration,
  goal,
  days: index === 6 ? [0, 1, 2, 3, 4] : [],
  lead: index === 2 ? 10 : null,
}));
const done = {};
for (const i of [0, 1, 4])
  done[rules[i].id + "@" + rules[i].day] = rules[i].day;
const history = [
  "Sketch a page",
  "Plan tomorrow",
  "Read a chapter",
  "Practice guitar",
];
[2, 4, 2, 1, 3, 1].forEach((count, index) => {
  const date = day(index + 9);
  for (const title of history.slice(0, count)) {
    const id = String(rules.length);
    rules.push({
      id,
      title,
      at: null,
      day: date,
      duration: 30,
      lead: null,
      days: [],
    });
    done[id + "@" + date] = date;
  }
});
const plan = {
  rules,
  done,
  changes: {},
  goals: [
    { id: "portfolio", title: "Publish portfolio" },
    { id: "writing", title: "Write a short story" },
  ],
  drinks: Array.from({ length: 5 }, (_, i) => ({
    day: day(15),
    ml: 250,
    time: Date.UTC(2026, 11, 15, 1, 30 * i),
  })),
  water: { target: 2000, size: 250, interval: 0, from: 540, until: 1200 },
};
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "en-US",
    timezoneId: "Asia/Kolkata",
    offline: true,
  });
  await page.clock.setFixedTime(new Date("2026-12-15T09:41:00+05:30"));
  await page.addInitScript(
    (data) => localStorage.setItem("dewstep.v1", JSON.stringify(data)),
    plan,
  );
  await page.goto(app.href);
  await page.getByText("Draft case study", { exact: true }).first().waitFor();
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    for (const name of ["Today", "Schedule", "Goals", "Review"]) {
      await page.getByRole("button", { name, exact: true }).click();
      await page.waitForTimeout(240);
      const png = await page.screenshot({ animations: "disabled" });
      await writeFile(
        new URL(name.toLowerCase() + "-" + colorScheme + ".png", out),
        png,
      );
    }
  }
} finally {
  await browser.close();
}
