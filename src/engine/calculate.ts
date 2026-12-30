import { depreciateYear, openingNetBlock, type YearDepreciation } from "./depreciation";
import { buildLoanSchedule, debtByYearEnd } from "./loans";
import { addYears, round2, yearLabel } from "./money";
import {
  computeDscr,
  computeMpbf,
  computeRatios,
  drawingPowerAmount,
  enrichBalance,
  enrichOperating,
  fundFlow,
  yearChecks,
} from "./statements";
import type {
  BalanceFigures,
  ComputedReport,
  ComputedYear,
  MonthRow,
  OperatingFigures,
  Project,
  YearKind,
} from "./types";

function kindFor(index: number, actualYears: number): YearKind {
  if (index < actualYears) return "Actual";
  if (index === actualYears) return "Estimated";
  return "Projected";
}

function sumDebt(loans: Project["loans"], schedules: MonthRow[][], yearEnd: string, openingFallback: number[]) {
  let interest = 0;
  let principal = 0;
  let closing = 0;
  let nextPrincipal = 0;
  loans.forEach((_, index) => {
    const debt = debtByYearEnd(schedules[index], yearEnd);
    const loanClosing = debt.closing < 0 ? openingFallback[index] : debt.closing;
    interest += debt.interest;
    principal += debt.principal;
    closing += Math.max(0, loanClosing);
    nextPrincipal += debt.nextYearPrincipal;
  });
  return {
    interest: round2(interest),
    principal: round2(principal),
    closing: round2(closing),
    nextPrincipal: round2(nextPrincipal),
  };
}

function projectOperating(
  previous: OperatingFigures,
  assumptions: Project["assumptions"],
  depreciation: number,
  interest: number,
): OperatingFigures {
  const netSales = round2(previous.netSales * (1 + assumptions.salesGrowthPct / 100));
  const rawMaterial = round2(netSales * (assumptions.materialPct / 100));
  const powerFuel = round2(netSales * (assumptions.powerPct / 100));
  const directLabour = round2(netSales * (assumptions.labourPct / 100));
  const otherDirect = round2(netSales * (assumptions.otherDirectPct / 100));
  const openingStock = previous.closingStock;
  const consumptionBase = rawMaterial + powerFuel + directLabour + otherDirect;
  const closingStock = round2((assumptions.inventoryDays / 365) * Math.max(consumptionBase, rawMaterial));
  const sellingAdmin = round2(netSales * (assumptions.sgaPct / 100));
  const otherIncome = round2(netSales * (assumptions.otherIncomePct / 100));
  const draft: OperatingFigures = {
    netSales,
    rawMaterial,
    powerFuel,
    directLabour,
    otherDirect,
    openingStock,
    closingStock,
    depreciation: round2(depreciation),
    sellingAdmin,
    interest: round2(interest),
    otherIncome,
    tax: 0,
    drawings: 0,
  };
  const enriched = enrichOperating(draft);
  const tax = round2(Math.max(0, enriched.profitBeforeTax) * (assumptions.taxRatePct / 100));
  const pat = enriched.profitBeforeTax - tax;
  const drawings = round2(Math.max(0, pat) * (assumptions.drawingsPctOfPat / 100));
  return { ...draft, tax, drawings };
}

function splitTerm(closing: number, nextPrincipal: number) {
  const current = round2(Math.min(Math.max(0, closing), Math.max(0, nextPrincipal)));
  return { current, longTerm: round2(Math.max(0, closing - current)) };
}

export function calculateReport(project: Project): ComputedReport {
  const totalYears = project.actualYears + project.futureYears;
  const yearEnds = Array.from({ length: totalYears }, (_, index) => addYears(project.firstYearEnd, index));
  const schedules = project.loans.map((loan) => buildLoanSchedule(loan));
  const schedule = schedules.flat();
  const years: ComputedYear[] = [];

  let depState: YearDepreciation[] | null = null;
  const useAssets = project.assets.length > 0;

  for (let index = 0; index < totalYears; index += 1) {
    const yearEnd = yearEnds[index];
    const kind = kindFor(index, project.actualYears);
    let operating: OperatingFigures;
    let balance: BalanceFigures;
    let termInterest = 0;
    let termPrincipal = 0;
    let ccInterest = 0;

    if (index < project.actualYears) {
      const actual = project.actuals[index];
      operating = { ...actual.operating };
      balance = { ...actual.balance };
      const debt = sumDebt(
        project.loans,
        schedules,
        yearEnd,
        project.loans.map((loan) => loan.openingPrincipal),
      );
      termInterest = debt.interest;
      termPrincipal = debt.principal;
    } else {
      const previous = years[index - 1];
      const yearOffset = index - project.actualYears;
      let depreciation = previous.operating.depreciation;
      let grossBlock = previous.balance.grossBlock;
      let accumulated = previous.balance.accumulatedDepreciation;

      if (useAssets) {
        depState = depreciateYear(project.assets, yearOffset, depState);
        depreciation = round2(depState.reduce((sum, row) => sum + row.depreciation, 0));
        grossBlock = round2(depState.reduce((sum, row) => sum + row.closingGross, 0));
        const closingWdv = round2(depState.reduce((sum, row) => sum + row.closingWdv, 0));
        accumulated = round2(grossBlock - closingWdv);
      } else {
        depreciation = round2(previous.balance.netBlock * (project.assumptions.fallbackDepRatePct / 100));
        accumulated = round2(previous.balance.accumulatedDepreciation + depreciation);
      }

      const debt = sumDebt(
        project.loans,
        schedules,
        yearEnd,
        project.loans.map((loan) => loan.openingPrincipal),
      );
      termInterest = debt.interest;
      termPrincipal = debt.principal;
      const split = splitTerm(debt.closing || previous.balance.termLoans + previous.balance.currentMaturityTermLoan, debt.nextPrincipal);

      let cc = project.assumptions.proposedCcLimit || previous.balance.bankBorrowings;
      let projectedOp: OperatingFigures = previous.operating;
      let projectedBs: BalanceFigures = previous.balance;

      for (let pass = 0; pass < 8; pass += 1) {
        ccInterest = round2(cc * (project.assumptions.ccRatePct / 100));
        const unsecuredInterest = round2(previous.balance.unsecuredLoans * (project.assumptions.unsecuredInterestPct / 100));
        const interest = round2(ccInterest + termInterest + unsecuredInterest);
        projectedOp = projectOperating(previous.operating, project.assumptions, depreciation, interest);
        const enrichedOp = enrichOperating(projectedOp);
        const reserves = round2(previous.balance.reserves + enrichedOp.retainedProfit);
        const creditors = round2((project.assumptions.creditorDays / 365) * projectedOp.rawMaterial);
        const debtors = round2((project.assumptions.debtorDays / 365) * projectedOp.netSales);
        const otherCa = round2(projectedOp.netSales * (project.assumptions.otherCaPct / 100));
        const otherCl = round2(projectedOp.netSales * (project.assumptions.otherClPct / 100));
        const cashFloor = round2(projectedOp.netSales * (project.assumptions.cashDays / 365));

        const draft: BalanceFigures = {
          cash: 0,
          debtors,
          inventory: projectedOp.closingStock,
          otherCurrentAssets: otherCa,
          grossBlock,
          accumulatedDepreciation: accumulated,
          otherNonCurrentAssets: previous.balance.otherNonCurrentAssets,
          intangibleAssets: previous.balance.intangibleAssets,
          bankBorrowings: cc,
          creditors,
          otherCurrentLiabilities: otherCl,
          currentMaturityTermLoan: split.current,
          termLoans: split.longTerm,
          unsecuredLoans: previous.balance.unsecuredLoans,
          otherTermLiabilities: previous.balance.otherTermLiabilities,
          capital: previous.balance.capital,
          reserves,
        };
        const assetsWithoutCash =
          draft.debtors +
          draft.inventory +
          draft.otherCurrentAssets +
          (draft.grossBlock - draft.accumulatedDepreciation) +
          draft.otherNonCurrentAssets +
          draft.intangibleAssets;
        const liabilities =
          draft.bankBorrowings +
          draft.creditors +
          draft.otherCurrentLiabilities +
          draft.currentMaturityTermLoan +
          draft.termLoans +
          draft.unsecuredLoans +
          draft.otherTermLiabilities +
          draft.capital +
          draft.reserves;
        const cashPlug = round2(liabilities - assetsWithoutCash);
        if (cashPlug + 0.001 >= cashFloor) {
          const surplus = round2(cashPlug - cashFloor);
          const repay = round2(Math.min(Math.max(draft.bankBorrowings, 0), surplus));
          draft.cash = round2(cashPlug - repay);
          draft.bankBorrowings = round2(draft.bankBorrowings - repay);
        } else {
          draft.cash = cashFloor;
          draft.bankBorrowings = round2(cc + (cashFloor - cashPlug));
        }

        projectedBs = draft;
        if (Math.abs(draft.bankBorrowings - cc) < 0.02) break;
        cc = draft.bankBorrowings;
      }

      operating = projectedOp;
      balance = projectedBs;
    }

    const enrichedOp = enrichOperating(operating);
    const enrichedBs = enrichBalance(balance);
    const mpbf = computeMpbf(enrichedBs, enrichedOp.netSales);
    const ratios = computeRatios(enrichedOp, enrichedBs);
    const dscr = computeDscr(enrichedOp, termInterest || (kind === "Actual" ? 0 : termInterest), termPrincipal);
    const previousYear = years[index - 1];
    const checks = yearChecks(
      enrichedOp,
      enrichedBs,
      previousYear
        ? { reserves: previousYear.balance.reserves, retained: enrichedOp.retainedProfit }
        : null,
      dscr,
      mpbf,
      kind === "Actual" ? 0 : project.assumptions.proposedCcLimit,
    );

    if (kind !== "Actual") {
      const cashDays = enrichedOp.netSales ? (enrichedBs.cash * 365) / enrichedOp.netSales : 0;
      const ceilingDays = Math.max(45, project.assumptions.cashDays * 2);
      checks.push({
        id: "cash-days",
        label: "Cash within operating range",
        ok: cashDays <= ceilingDays + 0.5,
        detail: `Cash is ${cashDays.toFixed(0)} days of sales; review above ${ceilingDays.toFixed(0)} days.`,
      });
    }

    if (kind !== "Actual" && useAssets && index === project.actualYears) {
      const opening = openingNetBlock(project.assets);
      const lastNet = years[project.actualYears - 1]?.balance.netBlock ?? 0;
      checks.push({
        id: "asset-open",
        label: "Asset schedule opens at last actual net block",
        ok: Math.abs(opening - lastNet) < 0.1,
        detail: `Schedule ${opening.toFixed(2)}, last actual net block ${lastNet.toFixed(2)}.`,
      });
    }

    years.push({
      yearEnd,
      label: yearLabel(yearEnd),
      kind,
      operating: enrichedOp,
      balance: enrichedBs,
      termInterest,
      termPrincipal,
      ccInterest,
      mpbf,
      ratios,
      dscr,
      drawingPower: drawingPowerAmount(balance, project.drawingPower.stockMarginPct, project.drawingPower.debtorMarginPct),
      fundFlow: previousYear ? fundFlow(enrichedOp, enrichedBs, previousYear.balance) : null,
      checks,
    });
  }

  const dscrValues = years
    .filter((year) => year.kind !== "Actual" && year.dscr.dscr !== null)
    .map((year) => year.dscr.dscr as number);
  const averageDscr = dscrValues.length
    ? dscrValues.reduce((sum, value) => sum + value, 0) / dscrValues.length
    : null;

  return { years, schedule, averageDscr };
}

export function emptyOperating(): OperatingFigures {
  return {
    netSales: 0,
    rawMaterial: 0,
    powerFuel: 0,
    directLabour: 0,
    otherDirect: 0,
    openingStock: 0,
    closingStock: 0,
    depreciation: 0,
    sellingAdmin: 0,
    interest: 0,
    otherIncome: 0,
    tax: 0,
    drawings: 0,
  };
}

export function emptyBalance(): BalanceFigures {
  return {
    cash: 0,
    debtors: 0,
    inventory: 0,
    otherCurrentAssets: 0,
    grossBlock: 0,
    accumulatedDepreciation: 0,
    otherNonCurrentAssets: 0,
    intangibleAssets: 0,
    bankBorrowings: 0,
    creditors: 0,
    otherCurrentLiabilities: 0,
    currentMaturityTermLoan: 0,
    termLoans: 0,
    unsecuredLoans: 0,
    otherTermLiabilities: 0,
    capital: 0,
    reserves: 0,
  };
}
