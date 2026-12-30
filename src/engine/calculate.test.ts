import { describe, expect, it } from "vitest";
import { calculateReport } from "./calculate";
import { buildLoanSchedule } from "./loans";
import { createSampleProject } from "./sample";

describe("sample CMA", () => {
  const report = calculateReport(createSampleProject());

  it("keeps both actual years balanced", () => {
    const actuals = report.years.filter((year) => year.kind === "Actual");
    expect(actuals).toHaveLength(2);
    for (const year of actuals) {
      expect(Math.abs(year.balance.difference)).toBeLessThan(0.05);
      expect(year.operating.closingStock).toBe(year.balance.inventory);
    }
  });

  it("keeps sample current ratios at or above 1.33", () => {
    for (const year of report.years.filter((item) => item.kind === "Actual")) {
      expect(year.ratios.currentRatio ?? 0).toBeGreaterThanOrEqual(1.33);
    }
  });

  it("balances every projected year and carries stock forward", () => {
    for (let i = 1; i < report.years.length; i += 1) {
      const year = report.years[i];
      const previous = report.years[i - 1];
      if (year.kind === "Actual") continue;
      expect(Math.abs(year.balance.difference)).toBeLessThan(0.05);
      expect(year.operating.openingStock).toBe(previous.operating.closingStock);
      expect(year.balance.inventory).toBe(year.operating.closingStock);
    }
  });

  it("computes Method I, Method II and Nayak MPBF", () => {
    const year = report.years[2];
    expect(year.mpbf.methodI).toBeCloseTo(year.mpbf.workingCapitalGap * 0.75, 1);
    expect(year.mpbf.methodII).toBeCloseTo(Math.max(0, year.mpbf.workingCapitalGap - year.mpbf.currentAssets * 0.25), 1);
    expect(year.mpbf.nayak).toBeCloseTo(year.operating.netSales * 0.2, 1);
    expect(year.mpbf.assessed).toBe(year.mpbf.methodII);
  });

  it("keeps the sample bank checks clear", () => {
    const failures = report.years.flatMap((year) =>
      year.checks.filter((check) => !check.ok).map((check) => `${year.label} ${check.label}`),
    );
    expect(failures).toEqual([]);
    const estimated = report.years.find((year) => year.kind === "Estimated");
    expect(estimated?.mpbf.methodII).toBeGreaterThan(estimated?.balance.bankBorrowings ?? 0);
    expect(estimated?.mpbf.methodII).not.toBe(estimated?.balance.bankBorrowings);
  });

  it("produces a DSCR once term loans are repaid", () => {
    const estimated = report.years.find((year) => year.kind === "Estimated");
    expect(estimated?.dscr.denominator).toBeGreaterThan(0);
    expect(estimated?.dscr.dscr).toBeGreaterThan(0);
    expect(report.averageDscr).toBeGreaterThan(0);
  });
});

describe("loan schedule", () => {
  it("reduces a reducing-balance loan to zero", () => {
    const rows = buildLoanSchedule({
      id: "a",
      name: "TL",
      lender: "Bank",
      openingPrincipal: 36,
      annualRatePct: 12,
      remainingMonths: 12,
      moratoriumMonths: 0,
      method: "reducing",
      startDate: "2026-04-01",
    });
    expect(rows).toHaveLength(12);
    expect(rows[0].principal).toBeCloseTo(3, 1);
    expect(rows[11].closing).toBe(0);
    expect(rows[0].interest).toBeGreaterThan(rows[11].interest);
  });
});
