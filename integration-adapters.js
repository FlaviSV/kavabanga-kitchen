// Boundaries for future integrations. Fixtures never open a network connection.
import { z } from "zod";

const externalItem = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string(),
  unit: z.string().min(1),
  active: z.boolean(),
});
const attendanceEvent = z.object({
  id: z.string().min(1),
  terminal: z.string().min(1),
  externalId: z.string().min(1),
  at: z.iso.datetime({ offset: true }),
  direction: z.enum(["in", "out"]),
});

export function fixtureIntegration({ catalog = [], attendance = [] } = {}) {
  const items = z.array(externalItem).parse(catalog);
  const events = z.array(attendanceEvent).parse(attendance);
  return {
    async readCatalog() {
      return [...new Map(items.map((item) => [item.id, item])).values()];
    },
    async readAttendance(terminal) {
      return [
        ...new Map(
          events
            .filter((event) => event.terminal === terminal)
            .map((event) => [event.id, event]),
        ).values(),
      ];
    },
    async createInvoice() {
      throw new Error("Отправка в iiko не настроена");
    },
    async readActualCost() {
      return null;
    },
  };
}
