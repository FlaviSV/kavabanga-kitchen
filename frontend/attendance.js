const dayInMoscow = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Moscow",
});

export function attendanceDays(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const beg = new Date(entry.beg);
    const day = dayInMoscow.format(beg);
    const key = day + ":" + entry.uid;
    if (!groups.has(key))
      groups.set(key, { key, day, uid: entry.uid, entries: [] });
    groups.get(key).entries.push(entry);
  }
  return [...groups.values()]
    .map((group) => {
      const entries = group.entries.sort(
        (a, b) => Date.parse(a.beg) - Date.parse(b.beg) || a.id - b.id,
      );
      const lastStart = Date.parse(entries.at(-1).beg);
      const lastEnd = Math.max(
        0,
        ...entries
          .filter((entry) => entry.fin)
          .map((entry) => Date.parse(entry.fin)),
      );
      return {
        ...group,
        beg: entries[0].beg,
        fin: lastEnd > lastStart ? new Date(lastEnd).toISOString() : null,
        fromIiko: entries.some((entry) => entry.from_iiko),
      };
    })
    .sort((a, b) => b.day.localeCompare(a.day) || a.uid - b.uid);
}
