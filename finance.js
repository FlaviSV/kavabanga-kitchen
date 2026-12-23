import { z } from "zod";
import { day, id, money, str, valid } from "./common.js";

export async function finance(action, b, q, user) {
  if (action === "expenseVoid") {
    valid(
      (
        await q(
          "update expenses set void=true where id=$1 and not void and barter_invoice is null returning id",
          id.parse(b.id),
        )
      ).length,
    );
    return { message: "Расход отменён" };
  }
  if (action === "expense") {
    await q(
      "insert into expenses(day,category,note,amount,actor) values($1,$2,$3,$4,$5)",
      day.parse(b.day),
      str.max(100).parse(b.category),
      str.max(500).parse(b.note),
      money.parse(b.amount),
      user,
    );
    return { message: "Расход сохранён" };
  }
  const { from, to } = z.object({ from: day, to: day }).parse(b);
  valid(from <= to, "Проверьте даты отчёта");
  const [income] = await q(
    `select coalesce(sum(amount),0) as total,count(*)::int as count from payments
    where coalesce(paid,(at at time zone 'Europe/Moscow')::date) between $1 and $2`,
    from,
    to,
  );
  const expenses = await q(
    "select id,day::text,category,note,amount,barter_invoice from expenses where not void and day between $1 and $2 order by day desc,id desc",
    from,
    to,
  );
  const [expense] = await q(
    "select coalesce(sum(amount),0) as total from expenses where not void and day between $1 and $2",
    from,
    to,
  );
  return { income, expenses, total: expense.total };
}
