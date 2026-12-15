import type { Plan } from "../domain/planner";
import { decode } from "./snapshot";
const key = "dewstep.v1";
export function load(): Plan {
  const data = localStorage.getItem(key);
  return decode(data === null ? null : { version: 1, body: data });
}
export function save(plan: Plan) {
  localStorage.setItem(key, JSON.stringify(plan));
}
