import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nextRecurringDate,
  recurringList,
} from "../apps/web/src/recurringList.ts";
import type { Schedule } from "../packages/recurring/index.ts";
const base: Schedule = {
  id: "a",
  revision: 1,
  name: "Zulu",
  owner: null,
  kind: "bill",
  amount: 2000,
  estimated: false,
  category_id: "utilities",
  account_id: null,
  merchant: "",
  frequency: "monthly",
  start_date: "2026-01-01",
  end_date: null,
  days: [31],
  active: true,
  auto_match: false,
};
test("next due date respects recurring anchors, short months, paused and ended plans", () => {
  assert.equal(nextRecurringDate(base, "2026-02-01"), "2026-02-28");
  assert.equal(
    nextRecurringDate(
      { ...base, frequency: "biweekly", days: [], start_date: "2026-02-01" },
      "2026-02-16",
    ),
    "2026-03-01",
  );
  assert.equal(
    nextRecurringDate(
      { ...base, frequency: "weekly", days: [], start_date: "2026-02-01" },
      "2026-02-09",
    ),
    "2026-02-15",
  );
  assert.equal(
    nextRecurringDate(
      { ...base, frequency: "quarterly", days: [15] },
      "2026-02-01",
    ),
    "2026-04-15",
  );
  assert.equal(
    nextRecurringDate({ ...base, active: false }, "2026-02-01"),
    null,
  );
  assert.equal(
    nextRecurringDate({ ...base, end_date: "2026-01-31" }, "2026-02-01"),
    null,
  );
});
test("list defaults to alphabetical and filters kinds before sorting by due date and amount", () => {
  const income = {
    ...base,
    id: "b",
    name: "Alpha",
    kind: "income" as const,
    amount: 1000,
    days: [25],
  };
  const all = [base, income];
  const rows = (
    sort: "name" | "due" | "amount_desc" | "amount_asc" | "category",
    kind = "",
  ) => recurringList(all, "2026-02-01", "", kind, sort, (id) => id);
  assert.deepEqual(
    rows("name").map((x) => x.name),
    ["Alpha", "Zulu"],
  );
  assert.deepEqual(
    rows("due").map((x) => x.name),
    ["Alpha", "Zulu"],
  );
  assert.deepEqual(
    rows("amount_desc").map((x) => x.name),
    ["Zulu", "Alpha"],
  );
  assert.deepEqual(
    rows("name", "income").map((x) => x.name),
    ["Alpha"],
  );
});
