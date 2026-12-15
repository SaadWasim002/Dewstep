import { openDatabaseSync } from "expo-sqlite";
import type { Plan } from "../domain/planner";
import { initialize, readSnapshot, writeSnapshot, decode } from "./snapshot";

let db: ReturnType<typeof openDatabaseSync>;
export function load(): Plan {
  db = openDatabaseSync("dewstep.db");
  db.execSync(initialize);
  return decode(
    db.getFirstSync<{ version: number; body: string }>(readSnapshot),
  );
}
// A single SQLite statement commits the entire initial personal planner atomically.
export function save(p: Plan) {
  db.runSync(writeSnapshot, JSON.stringify(p));
}
