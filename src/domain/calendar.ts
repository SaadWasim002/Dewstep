// An ISO calendar day and a minute on the local clock. Do calendar arithmetic
// in UTC, then resolve a real instant only when scheduling an alert.
export type Day = string;
export const pad = (n: number) => String(n).padStart(2, "0");
export const localDay = (d = new Date()) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export function addDays(day: Day, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekday = (day: Day) =>
  (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7;
export const week = (day: Day) =>
  Array.from({ length: 7 }, (_, i) => addDays(day, i - weekday(day)));
export const shortDate = (day: Day) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const clock = (time: number) =>
  (Math.floor(time / 60) % 12 || 12) +
  ":" +
  pad(time % 60) +
  (time % 1440 < 720 ? " am" : " pm");
export function localTime(day: Day, time: number) {
  const [y, m, d] = day.split("-").map(Number);
  // A gap during spring forward shifts to the next valid time. In a fold,
  // JS Date selects the earlier instant, giving exactly one alert per key.
  return new Date(y, m - 1, d, 0, time);
}
