import assert from "node:assert/strict";
import test from "node:test";
import { connect } from "./db.js";
import { attendanceFromXml, syncIikoAttendance } from "./iiko-attendance.js";

const employee = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const record = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const beg = "2026-12-23T07:02:00+03:00";
const fin = "2026-12-23T19:02:00+03:00";
function row(end, id = record, person = employee) {
  return `<attendance><id>${id}</id><employeeId>${person}</employeeId>
    <dateFrom>2026-12-23T07:00:00+03:00</dateFrom><personalDateFrom>${beg}</personalDateFrom>
    ${end ? `<personalDateTo>${end}</personalDateTo>` : ""}</attendance>`;
}
const report = (...rows) => "<attendances>" + rows.join("") + "</attendances>";

test("iiko imports only mapped attendance, closes it once and preserves corrections", async () => {
  const db = await connect("memory");
  try {
    const uid = await db.tx(async (q) => {
      const [user] = await q("insert into users(login,name,hash,admin) values('cook','Регина','fixture',false) returning id");
      await q("insert into attendance_card_map values($1,'iiko-kitchen',$2)", user.id, employee);
      return user.id;
    });
    const unrelated = row(fin, record, "cccccccc-cccc-4ccc-8ccc-cccccccccccc");
    const zero = row(beg, "dddddddd-dddd-4ddd-8ddd-dddddddddddd");
    await db.tx((q) => q("insert into attendance (uid,beg) values($1,'2026-12-01T04:00:00Z')", uid));
    const read = () => db.tx((q) => q("select uid,beg,fin,iiko_id from attendance where iiko_id is not null"));
    let response = report(row(null), unrelated, zero);
    const client = { attendance: async () => response };
    assert.deepEqual(await syncIikoAttendance(db, client), { matched: 1, updated: 1 });
    assert.equal((await read())[0].fin, null);
    assert.equal(new Date((await read())[0].beg).toISOString(), "2026-12-23T04:02:00.000Z");
    response = report(row(fin));
    assert.equal((await syncIikoAttendance(db, client)).updated, 1);
    assert.equal((await syncIikoAttendance(db, client)).updated, 0);
    assert.equal((await read()).length, 1);
    await db.tx((q) => q("update attendance set iiko_manual=true where uid=$1", uid));
    response = report(row("2026-12-23T20:30:00+03:00"));
    assert.equal((await syncIikoAttendance(db, client)).updated, 0);
    assert.equal(new Date((await read())[0].fin).toISOString(), "2026-12-23T16:02:00.000Z");
    assert.throws(() => attendanceFromXml("<html>error</html>", new Map([[employee, uid]])));
  } finally {
    await db.close();
  }
});
