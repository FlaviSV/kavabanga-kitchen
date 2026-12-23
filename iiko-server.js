import { createHash } from "node:crypto";
import { z } from "zod";

export function iikoServer(env = process.env) {
  async function read(attendance, path, query) {
    const host = attendance ? env.IIKO_ATTENDANCE_URL : env.IIKO_BASE_URL;
    const login = attendance ? env.IIKO_ATTENDANCE_LOGIN : env.IIKO_LOGIN;
    const password = attendance
      ? env.IIKO_ATTENDANCE_PASSWORD
      : env.IIKO_PASS_TEXT;
    if (!host || !login || !password)
      throw Error("Параметры подключения не заполнены");
    const base = URL.parse(host);
    if (!base || base.protocol !== "https:" || base.username || base.password)
      throw Error("Нужен HTTPS-адрес без учётных данных");
    async function get(method, params) {
      const url = new URL("/resto/api/" + method, base);
      url.search = new URLSearchParams(params);
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      }).catch(() => {
        throw Error("Ошибка соединения iikoServer");
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw Error(method + " · HTTP " + response.status);
      }
      return response.text();
    }
    const pass = createHash("sha1").update(password).digest("hex");
    const key = (await get("auth", { login, pass })).trim();
    if (!/^[\w-]{16,256}$/.test(key))
      throw Error("Не получен ключ сессии iikoServer");
    try {
      return await get(path, { ...query, key });
    } finally {
      await get("logout", { key }).catch(() => {});
    }
  }
  return {
    stores: () => read(false, "corporation/stores/", {}),
    products: () =>
      read(false, "v2/entities/products/list", { includeDeleted: "true" }),
    productGroups: () =>
      read(false, "v2/entities/products/group/list", {
        includeDeleted: "true",
      }),
    measureUnits: () =>
      read(false, "v2/entities/list", {
        rootType: "MeasureUnit",
        includeDeleted: "true",
      }),
    outgoingInvoice: (number) =>
      read(false, "documents/export/outgoingInvoice/byNumber", {
        number: z
          .string()
          .regex(/^\d{1,32}$/)
          .parse(number),
        currentYear: "true",
      }),
    attendanceEmployees: () => read(true, "employees", {}),
    attendance: (from, to = from) => {
      const start = z.iso.date().parse(from);
      const end = z.iso.date().parse(to);
      const days = (Date.parse(end) - Date.parse(start)) / 86400000;
      if (days < 0 || days > 30)
        throw Error("Выберите период до 31 дня включительно");
      return read(true, "employees/attendance", { from: start, to: end });
    },
  };
}
