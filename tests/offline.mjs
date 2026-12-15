import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: "en-US",
    timezoneId: "Asia/Kolkata",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().startsWith("http")) errors.push(r.url());
  });
  page.setDefaultTimeout(6000);
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date("2026-12-15T09:41:00+05:30"));
  const url = new URL("../dist/Dewstep.html", import.meta.url).href;
  await page.goto(url);
  const tap = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const title = (name) => page.getByLabel("Title").fill(name);
  const has = async (str) => {
    await page
      .getByText(str, { exact: true })
      .first()
      .waitFor({ state: "visible" });
  };
  await tap("Goals");
  await tap("Create a goal");
  await title("Portfolio");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create goal" })
    .click();
  await tap("Add a step");
  await title("Draft case study");
  const schedule = async (time) => {
    await page.getByRole("switch", { name: "Reserve a time block" }).click();
    await page.getByLabel("Start", { exact: true }).fill(time);
  };
  await schedule("21:00");
  await tap("10 min before");
  await tap("Add task");
  await has("Draft case study");
  await tap("Today");
  await tap("New task");
  await title("Evening walk");
  await schedule("18:00");
  await tap("Daily");
  await tap("Add task");
  await tap("New task");
  await title("Read 10 pages");
  await tap("Add task");
  await tap("Log water");
  await tap("Log water");
  await page.reload();
  await has("500 / 2,000 ml");
  await tap("Undo last glass");
  await has("250 / 2,000 ml");

  await tap("Complete Draft case study");
  await tap("Goals");
  await has("1/1");
  await tap("Review");
  await has("1 task completed");
  await tap("Schedule");
  await tap("New task");
  await title("Conflict");
  if (!(await page.getByLabel("Start", { exact: true }).count()))
    await page.getByRole("switch", { name: "Reserve a time block" }).click();
  await page.getByLabel("Start", { exact: true }).fill("18:10");
  await tap("Add task");
  await page.getByText(/Overlaps/).waitFor();
  await tap("Close");
  await page.getByText("Evening walk", { exact: true }).first().click();
  await page.getByLabel("Start", { exact: true }).fill("19:00");
  await tap("Save changes");
  await has("7:00 pm");
  await tap("Next week");
  await has("6:00 pm");
  await tap("Previous week");
  await has("7:00 pm");
  await tap("Today");
  await page.emulateMedia({ colorScheme: "dark" });
  await tap("Water settings");
  await tap("120 min");
  await tap("Save changes");
  await page.reload();
  const data = JSON.parse(
    await page.evaluate(() => localStorage.getItem("dewstep.v1")),
  );
  assert.equal(data.water.interval, 120);
  assert.equal(data.rules.length, 3);
  assert.equal(Object.keys(data.changes).length, 1);
  console.log("browser workflow ok");
  await page.goto("about:blank");
  await page.goto(url);
  await has("250 / 2,000 ml");
  await tap("Goals");
  await tap("Edit goal Portfolio");
  await title("Design portfolio");
  await tap("Save changes");
  await tap("Edit goal Design portfolio");
  await tap("Delete");
  await tap("Confirm deletion");
  await has("Create a goal");
  await tap("Today");
  await has("Draft case study");
  await page
    .locator('[role="button"]')
    .getByText("Evening walk", { exact: true })
    .last()
    .click();
  await tap("This and future");
  await page.getByLabel("Start", { exact: true }).fill("17:30");
  await tap("Save changes");
  await tap("Schedule");
  await tap("Next week");
  await has("5:30 pm");
  await page.getByText("Evening walk", { exact: true }).first().click();
  await tap("Delete");
  await tap("Confirm deletion");
  await has("Your timetable is open.");
  await tap("Next week");
  await has("5:30 pm");
  console.log(
    "Reopen, goal changes, series editing and exception deletion passed offline",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
