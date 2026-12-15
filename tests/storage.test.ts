import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  initialize,
  decode,
  readSnapshot,
  writeSnapshot,
} from "../src/services/snapshot";
import { emptyPlan, insert, toggle } from "../src/domain/planner";

test("SQLite preserves a complete planner across a database reopen", () => {
  const folder = mkdtempSync(join(tmpdir(), "dewstep-test-"));
  const file = join(folder, "planner.sqlite");
  let db = new DatabaseSync(file);
  try {
    db.exec(initialize);
    const first = insert(emptyPlan(), {
      id: "task",
      title: "Study O'Brien’s notes",
      day: "2026-12-15",
      days: [1],
      at: 645,
      duration: 15,
      lead: 10,
    });
    db.prepare(writeSnapshot).run(JSON.stringify(first));
    const second = toggle(first, "task@2026-12-15", "2026-12-15");
    db.prepare(writeSnapshot).run(JSON.stringify(second));
    db.close();
    db = new DatabaseSync(file);
    db.exec(initialize);
    const rows = db.prepare(readSnapshot).all();
    assert.equal(rows.length, 1);
    assert.deepEqual(
      decode({ version: Number(rows[0].version), body: String(rows[0].body) }),
      second,
    );
  } finally {
    db.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
test("missing, invalid and newer snapshots are distinguished", () => {
  assert.deepEqual(decode(null), emptyPlan());
  assert.throws(() => decode({ version: 1, body: "{}" }), /Invalid/);
  assert.throws(
    () => decode({ version: 2, body: JSON.stringify(emptyPlan()) }),
    /Unsupported/,
  );
});
