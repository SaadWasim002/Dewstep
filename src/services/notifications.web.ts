import type { Plan } from "../domain/planner";
export async function sync(p: Plan, _ask: boolean) {
  return p.water.interval ||
    p.rules.some((t) => t.lead !== null) ||
    Object.values(p.changes).some((t) => t?.lead != null)
    ? "Reminder delivery is available in the phone app."
    : "";
}
