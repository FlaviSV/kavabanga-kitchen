import assert from "node:assert/strict";
import test from "node:test";
import { attendanceDays } from "./frontend/attendance.js";

test("one Moscow day uses the first entry and last actual exit", () => {
  const entries = [
    {
      id: 2,
      uid: 1,
      beg: "2026-12-23T10:54:00+03:00",
      fin: "2026-12-23T15:05:00+03:00",
    },
    {
      id: 1,
      uid: 1,
      beg: "2026-12-23T08:29:00+03:00",
      fin: "2026-12-23T10:53:00+03:00",
    },
    {
      id: 3,
      uid: 1,
      beg: "2026-12-23T15:16:00+03:00",
      fin: null,
      from_iiko: true,
    },
    { id: 4, uid: 2, beg: "2026-12-22T22:10:00Z", fin: "2026-12-23T03:00:00Z" },
  ];
  const days = attendanceDays(entries);
  assert.equal(days.length, 2);
  assert.equal(days[0].beg, entries[1].beg);
  assert.equal(days[0].fin, null);
  assert.equal(days[0].fromIiko, true);
  assert.equal(days[1].day, "2026-12-23");
  entries[2].fin = "2026-12-23T19:41:00+03:00";
  assert.equal(attendanceDays(entries)[0].fin, "2026-12-23T16:41:00.000Z");
});
