import { emptyPlan, type Plan } from "../domain/planner";

// Keep these statements independent of Expo so desktop SQLite can run the
// same persistence tests as the mobile adapter.
export const initialize =
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS planner (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL, body TEXT NOT NULL)";
export const readSnapshot = "SELECT version,body FROM planner WHERE id=1";
export const writeSnapshot =
  "INSERT OR REPLACE INTO planner(id,version,body) VALUES(1,1,?)";

export function decode(row: { version: number; body: string } | null): Plan {
  if (!row) return emptyPlan();
  if (row.version !== 1) throw Error("Unsupported planner version");
  const data = JSON.parse(row.body);
  if (
    !data ||
    !Array.isArray(data.rules) ||
    !Array.isArray(data.goals) ||
    !Array.isArray(data.drinks) ||
    !data.changes ||
    !data.done ||
    !data.water ||
    data.rules.some(
      (r: Plan["rules"][number]) =>
        !r?.id ||
        !Array.isArray(r.days) ||
        typeof r.title !== "string" ||
        typeof r.day !== "string",
    )
  ) {
    throw Error("Invalid planner data");
  }
  return data;
}
