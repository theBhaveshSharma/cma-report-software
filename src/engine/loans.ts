import { fyEndForMonth, monthKey, round2 } from "./money";
import type { MonthRow, TermLoan } from "./types";

export interface YearDebt {
  interest: number;
  principal: number;
  closing: number;
  nextYearPrincipal: number;
}

function emiAmount(principal: number, monthlyRate: number, months: number): number {
  if (months <= 0) return 0;
  if (monthlyRate === 0) return principal / months;
  const factor = (1 + monthlyRate) ** months;
  return (principal * monthlyRate * factor) / (factor - 1);
}

export function buildLoanSchedule(loan: TermLoan): MonthRow[] {
  const rows: MonthRow[] = [];
  const start = new Date(`${loan.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || loan.openingPrincipal <= 0 || loan.remainingMonths <= 0) {
    return rows;
  }

  let balance = loan.openingPrincipal;
  const monthlyRate = loan.annualRatePct / 100 / 12;
  const moratorium = Math.max(0, Math.floor(loan.moratoriumMonths));
  const repayMonths = Math.max(1, Math.floor(loan.remainingMonths));
  let fixedPrincipal = 0;
  let emi = 0;
  let repaymentStarted = false;

  const totalMonths = moratorium + repayMonths;
  for (let i = 0; i < totalMonths && balance > 0.005; i += 1) {
    const cursor = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const opening = balance;
    const interest = opening * monthlyRate;
    let principal = 0;

    if (i >= moratorium) {
      if (!repaymentStarted) {
        fixedPrincipal = opening / repayMonths;
        emi = emiAmount(opening, monthlyRate, repayMonths);
        repaymentStarted = true;
      }
      if (loan.method === "emi") {
        principal = Math.min(opening, Math.max(0, emi - interest));
      } else {
        principal = Math.min(opening, fixedPrincipal);
      }
      if (i === totalMonths - 1) principal = opening;
    }

    balance = Math.max(0, opening - principal);
    rows.push({
      loanId: loan.id,
      loanName: loan.name,
      month: monthKey(cursor.getFullYear(), cursor.getMonth()),
      opening: round2(opening),
      interest: round2(interest),
      principal: round2(principal),
      closing: round2(balance),
    });
    void fyEndForMonth(cursor.getFullYear(), cursor.getMonth());
  }

  return rows;
}

export function debtByYearEnd(rows: MonthRow[], yearEnd: string): YearDebt {
  const [fyYear] = yearEnd.split("-").map(Number);
  const inYear = rows.filter((row) => {
    const [mon, yearText] = row.month.split(" ");
    const monthIndex = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(mon);
    const year = Number(yearText);
    return fyEndForMonth(year, monthIndex) === yearEnd;
  });

  const nextEnd = `${fyYear + 1}-03-31`;
  const nextYear = rows.filter((row) => {
    const [mon, yearText] = row.month.split(" ");
    const monthIndex = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(mon);
    return fyEndForMonth(Number(yearText), monthIndex) === nextEnd;
  });

  const closing = inYear.length ? inYear[inYear.length - 1].closing : rows.length ? 0 : 0;
  const hadActivity = inYear.length > 0;
  const prior = rows.filter((row) => {
    const [mon, yearText] = row.month.split(" ");
    const monthIndex = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(mon);
    return fyEndForMonth(Number(yearText), monthIndex) < yearEnd;
  });

  let closingBalance = closing;
  if (!hadActivity) {
    closingBalance = prior.length ? prior[prior.length - 1].closing : 0;
    if (!prior.length && rows.length) {
      // Schedule has not started yet; caller supplies opening separately.
      closingBalance = -1;
    }
  }

  return {
    interest: round2(inYear.reduce((sum, row) => sum + row.interest, 0)),
    principal: round2(inYear.reduce((sum, row) => sum + row.principal, 0)),
    closing: round2(closingBalance),
    nextYearPrincipal: round2(nextYear.reduce((sum, row) => sum + row.principal, 0)),
  };
}
