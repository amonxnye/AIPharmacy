// Groups sales into one total per calendar day (local time), oldest first.
export interface DayTotal {
  date: Date; // midnight, local time
  total: number;
}

export function startOfDayNDaysAgo(days: number, now: Date = new Date()): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d;
}

export function bucketDailyTotals(
  sales: { createdAt: Date; total: number }[],
  days: number,
  now: Date = new Date()
): DayTotal[] {
  const start = startOfDayNDaysAgo(days, now);
  const out: DayTotal[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.push({ date: d, total: 0 });
  }
  for (const sale of sales) {
    const day = new Date(sale.createdAt);
    day.setHours(0, 0, 0, 0);
    // Round, because a DST change makes a day 23 or 25 hours long.
    const index = Math.round((day.getTime() - start.getTime()) / 86_400_000);
    if (index >= 0 && index < days) out[index].total += sale.total;
  }
  return out;
}
