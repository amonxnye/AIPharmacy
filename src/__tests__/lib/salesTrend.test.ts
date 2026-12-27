import { bucketDailyTotals, startOfDayNDaysAgo } from "@/lib/salesTrend";

describe("bucketDailyTotals", () => {
  const now = new Date(2026, 11, 27, 15, 0, 0); // 27 Dec 2026, 3 PM local

  it("returns one bucket per day, oldest first, starting at midnight", () => {
    const days = bucketDailyTotals([], 7, now);
    expect(days).toHaveLength(7);
    expect(days[0].date).toEqual(new Date(2026, 11, 21));
    expect(days[6].date).toEqual(new Date(2026, 11, 27));
    expect(days.every((d) => d.total === 0)).toBe(true);
  });

  it("sums sales into the right day and ignores sales outside the window", () => {
    const days = bucketDailyTotals(
      [
        { createdAt: new Date(2026, 11, 27, 9), total: 1000 },
        { createdAt: new Date(2026, 11, 27, 23, 59), total: 500 },
        { createdAt: new Date(2026, 11, 21, 0, 0), total: 200 },
        { createdAt: new Date(2026, 11, 20, 23, 59), total: 999 },
      ],
      7,
      now
    );
    expect(days[6].total).toBe(1500);
    expect(days[0].total).toBe(200);
    expect(days.reduce((s, d) => s + d.total, 0)).toBe(1700);
  });

  it("starts the window at local midnight", () => {
    expect(startOfDayNDaysAgo(1, now)).toEqual(new Date(2026, 11, 27));
  });
});
