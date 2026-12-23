import Excel from "exceljs";
import { z } from "zod";
import { valid, sha, guest, phone, register, credit } from "./common.js";
import { similarGuests, socialKey } from "./guest-identity.js";

function cellValue(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value && typeof value === "object") {
    if ("result" in value) return cellValue(value.result);
    if ("richText" in value)
      return value.richText
        .map(({ text }) => text)
        .join("")
        .trim();
    if ("text" in value) return cellValue(value.text || value.hyperlink);
    return "";
  }
  return String(value ?? "").trim();
}

function phoneValue(value) {
  const text = value?.hyperlink?.startsWith("tel:")
    ? value.hyperlink.slice(4)
    : cellValue(value);
  return text
    .replace(/^\s*tel:/i, "")
    .replace(/[\u00a0\u202f]/g, " ")
    .trim();
}

const aliases = [
  /^(фио|ф и о|имя|имя гостя|фамилия имя отчество|гость)$/,
  /^(телефон|номер|номер телефона|мобильный)$/,
  /^(дата|дата рождения|день рождения|др)$/,
  /^(сумма|баланс|бонусы|баланс бонусов|число бонусов)$/,
  /^(соц сеть|соцсеть|соцсети|социальная сеть|социальные сети|соц сети|ник|ссылка)$/,
];
const optional = new Set([1, 2, 4]);
const normalizedHeader = (text) =>
  text
    .toLowerCase()
    .replace(/[^а-яёa-z0-9]+/g, " ")
    .trim();

function birthDate(text) {
  const [whole, d, m, y] =
    text.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/) || [];
  return whole ? y + "-" + m.padStart(2, "0") + "-" + d.padStart(2, "0") : text;
}

export async function sheet(a, b, q, u) {
  const book = new Excel.Workbook();
  if (a === "export") {
    const log = b.log === true;
    const rows = await q(
      log
        ? "select l.at,l.delta,l.before,l.after,l.gid,l.oid,u.name,l.reason,l.batch,l.event from ledger l join users u on u.id=l.actor order by l.id"
        : "select name,raw,birth::text,balance,social from guests where active order by id",
    );
    const s = book.addWorksheet(log ? "Операции" : "Гости");
    s.addRow(
      log
        ? [
            "Дата",
            "Изменение",
            "До",
            "После",
            "Гость",
            "Заказ",
            "Сотрудник",
            "Основание",
            "Партия",
            "Событие",
          ]
        : ["ФИО", "Телефон", "Дата рождения", "Баланс", "Соцсеть"],
    );
    for (const row of rows)
      s.addRow(
        Object.entries(row).map(([k, v]) =>
          ["delta", "before", "after", "balance"].includes(k) ? Number(v) : v,
        ),
      );
    s.columns.forEach((c) => (c.width = 26));
    s.getRow(1).font = { bold: true };
    return Buffer.from(await book.xlsx.writeBuffer());
  }
  const data = Buffer.from(z.string().parse(b.data), "base64"),
    hash = sha(data);
  valid(data.length <= 2e6, "До 2 МБ");
  let size = 0;
  for (
    let i = 0;
    (i = data.indexOf(Buffer.from("504b0102", "hex"), i)) !== -1;
    i++
  ) {
    valid(i + 24 < data.length);
    size += data.readUInt32LE(i + 24);
  }
  valid(size > 0 && size < 16e6, "Недопустимый размер архива");
  valid(
    !(await q("select hash from batches where hash=$1", hash)).length,
    "Партия уже загружена",
  );
  try {
    await book.xlsx.load(data);
  } catch {
    valid(false, "Нужен файл XLSX");
  }
  const s = book.worksheets[0];
  valid(
    s && s.rowCount > 1 && s.rowCount <= 1001 && s.columnCount <= 100,
    "От 1 до 1000 строк, до 100 столбцов",
  );
  const header = s.getRow(1);
  const columns = Array.from({ length: s.columnCount }, (_, index) => {
    const cell = header.getCell(index + 1);
    const value = cellValue(cell.value);
    return {
      index: index + 1,
      value,
      letter: cell.address.replace(/[0-9]+$/, ""),
    };
  });
  const sampleSize = Math.min(s.rowCount, 41);
  const filled = ({ index }) => {
    let count = 0;
    for (let row = 2; row <= sampleSize; row++)
      if (cellValue(s.getRow(row).getCell(index).value)) count++;
    return count;
  };
  const infer = aliases.map((pattern) => {
    const matches = columns.filter(({ value }) =>
      pattern.test(normalizedHeader(value)),
    );
    if (matches.length <= 1) return matches[0]?.index ?? 0;
    return matches
      .map((column) => ({ index: column.index, count: filled(column) }))
      .sort((a, b) => b.count - a.count)[0].index;
  });
  const reserved = new Set(infer.filter(Boolean));
  for (const [i, index] of infer.entries()) {
    if (!index && !optional.has(i)) {
      const fallback =
        columns.find(
          (col) => !reserved.has(col.index) && col.index === i + 1,
        ) || columns.find((col) => !reserved.has(col.index));
      if (fallback) {
        infer[i] = fallback.index;
        reserved.add(fallback.index);
      }
    }
  }
  const map = z
    .array(z.coerce.number().int().min(0).max(100))
    .min(4)
    .max(5)
    .parse(b.map ?? infer);
  if (map.length === 4) map.push(0);
  const selected = map.filter(Boolean);
  valid(
    map.every((index, i) => optional.has(i) || index !== 0),
    "Выберите ФИО и баланс",
  );
  valid(
    new Set(selected).size === selected.length &&
      selected.every((n) => n <= s.columnCount),
    "Для каждого поля выберите отдельный столбец",
  );
  let rows = [],
    seen = new Set();
  for (let i = 2; i <= s.rowCount; i++) {
    const [name, raw, birth, value, social] = map.map((n, field) => {
      if (!n) return "";
      const value = s.getRow(i).getCell(n).value;
      return field === 1 ? phoneValue(value) : cellValue(value);
    });
    if (![name, raw, birth, value, social].some(Boolean)) continue;
    const g = guest.safeParse({
        name,
        raw,
        birth: birth ? birthDate(birth) : null,
        social: social || null,
      }),
      amount = Number(value.replace(/[\s\u00a0]/g, "").replace(",", "."));
    if (
      !g.success ||
      !value ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 1e7 ||
      !z.number().multipleOf(0.001).safeParse(amount).success
    ) {
      rows.push({
        row: i,
        name,
        raw,
        error: "Проверьте ФИО, телефон, дату, соцсеть и баланс",
      });
      continue;
    }
    const keys = [
      phone(raw) && "phone:" + phone(raw),
      socialKey(social) && "social:" + socialKey(social),
    ].filter(Boolean);
    if (!keys.length) keys.push("name:" + name.toLowerCase());
    const matches = await similarGuests(q, g.data);
    rows.push({
      row: i,
      ...g.data,
      amount,
      matches,
      duplicate: keys.some((key) => seen.has(key)),
    });
    keys.forEach((key) => seen.add(key));
  }
  const preview = sha(JSON.stringify({ hash, rows }));
  if (a === "preview")
    return {
      preview,
      rows,
      map,
      headers: columns.map(({ value, letter }) =>
        value ? value + " · " + letter : "Столбец " + letter,
      ),
    };
  valid(b.preview === preview && b.confirm === true, "Повторите предпросмотр");
  await q(
    "insert into batches(hash,actor,report) values($1,$2,$3)",
    hash,
    u,
    JSON.stringify({ rows, choices: b.choices }),
  );
  for (const [i, r] of rows.entries()) {
    const choice = b.choices?.[i];
    if (!choice || choice === "skip" || r.error) continue;
    valid(!r.duplicate, "Повтор данных гостя в файле");
    if (choice === "new") {
      valid(!r.matches.length, "Нельзя повторно импортировать баланс");
      const gid = await register(q, r);
      await credit(q, u, gid, hash + "-" + i, r.amount, "Начальный баланс", {
        batch: hash,
      });
    } else {
      valid(r.matches.some((m) => String(m.id) === choice));
      await q(
        "update guests set name=$2,raw=coalesce(nullif($3,''),raw),phone=coalesce($4,phone),birth=case when $7 then $5 else birth end,social=case when $8 then $6 else social end where id=$1",
        choice,
        r.name,
        r.raw,
        phone(r.raw) || null,
        r.birth,
        r.social,
        Boolean(map[2]),
        Boolean(map[4]),
      );
    }
  }
  return { message: "Партия сохранена" };
}
