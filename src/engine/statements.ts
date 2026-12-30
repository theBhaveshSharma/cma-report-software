import { ratio, round2 } from "./money";
import type {
  BalanceFigures,
  CheckResult,
  DscrResult,
  FundFlowResult,
  MpbfResult,
  OperatingFigures,
  RatioResult,
} from "./types";

export function costOfSales(op: OperatingFigures): number {
  return round2(
    op.openingStock + op.rawMaterial + op.powerFuel + op.directLabour + op.otherDirect + op.depreciation - op.closingStock,
  );
}

export function enrichOperating(op: OperatingFigures) {
  const cos = costOfSales(op);
  const grossProfit = round2(op.netSales - cos);
  const operatingProfit = round2(grossProfit - op.sellingAdmin);
  const profitBeforeTax = round2(operatingProfit - op.interest + op.otherIncome);
  const profitAfterTax = round2(profitBeforeTax - op.tax);
  const retainedProfit = round2(profitAfterTax - op.drawings);
  return {
    ...op,
    costOfSales: cos,
    grossProfit,
    operatingProfit,
    profitBeforeTax,
    profitAfterTax,
    retainedProfit,
  };
}

export function enrichBalance(bs: BalanceFigures) {
  const netBlock = round2(bs.grossBlock - bs.accumulatedDepreciation);
  const currentAssets = round2(bs.cash + bs.debtors + bs.inventory + bs.otherCurrentAssets);
  const currentLiabilities = round2(
    bs.bankBorrowings + bs.creditors + bs.otherCurrentLiabilities + bs.currentMaturityTermLoan,
  );
  const totalAssets = round2(currentAssets + netBlock + bs.otherNonCurrentAssets + bs.intangibleAssets);
  const totalLiabilities = round2(
    currentLiabilities + bs.termLoans + bs.unsecuredLoans + bs.otherTermLiabilities + bs.capital + bs.reserves,
  );
  return {
    ...bs,
    netBlock,
    currentAssets,
    currentLiabilities,
    totalAssets,
    totalLiabilities,
    difference: round2(totalAssets - totalLiabilities),
  };
}

export function computeMpbf(bs: ReturnType<typeof enrichBalance>, netSales: number): MpbfResult {
  const otherCurrentLiabilities = round2(bs.currentLiabilities - bs.bankBorrowings);
  const workingCapitalGap = round2(bs.currentAssets - otherCurrentLiabilities);
  const netWorkingCapital = round2(bs.currentAssets - bs.currentLiabilities);
  const methodIMargin = round2(workingCapitalGap * 0.25);
  const gapLessNwc = round2(workingCapitalGap - netWorkingCapital);
  const methodI = round2(Math.max(0, workingCapitalGap - methodIMargin));
  const methodIIMargin = round2(bs.currentAssets * 0.25);
  const methodII = round2(Math.max(0, workingCapitalGap - methodIIMargin));
  const nayakNeed = round2(netSales * 0.25);
  const nayakMargin = round2(netSales * 0.05);
  const nayak = round2(Math.max(0, nayakNeed - nayakMargin));
  return {
    currentAssets: bs.currentAssets,
    otherCurrentLiabilities,
    workingCapitalGap,
    netWorkingCapital,
    methodIMargin,
    methodI,
    methodIIMargin,
    methodII,
    nayakNeed,
    nayakMargin,
    nayak,
    gapLessNwc,
    assessed: methodII,
  };
}

export function computeRatios(
  op: ReturnType<typeof enrichOperating>,
  bs: ReturnType<typeof enrichBalance>,
): RatioResult {
  const tol = round2(bs.currentLiabilities + bs.termLoans + bs.unsecuredLoans + bs.otherTermLiabilities);
  const tnw = round2(bs.capital + bs.reserves - bs.intangibleAssets);
  const purchases = op.rawMaterial;
  return {
    currentRatio: ratio(bs.currentAssets, bs.currentLiabilities),
    tol,
    tnw,
    tolTnw: ratio(tol, tnw),
    netProfitMargin: ratio(op.profitAfterTax * 100, op.netSales),
    debtorDays: ratio(bs.debtors * 365, op.netSales),
    inventoryDays: ratio(bs.inventory * 365, op.costOfSales),
    creditorDays: ratio(bs.creditors * 365, purchases),
    interestCover: ratio(op.operatingProfit, op.interest),
  };
}

export function computeDscr(
  op: ReturnType<typeof enrichOperating>,
  termInterest: number,
  principal: number,
): DscrResult {
  const numerator = round2(op.profitAfterTax + op.depreciation + termInterest);
  const denominator = round2(principal + termInterest);
  return {
    pat: op.profitAfterTax,
    depreciation: op.depreciation,
    termInterest: round2(termInterest),
    principal: round2(principal),
    numerator,
    denominator,
    dscr: denominator > 0 ? numerator / denominator : null,
  };
}

export function drawingPowerAmount(bs: BalanceFigures, stockMarginPct: number, debtorMarginPct: number): number {
  const stock = bs.inventory * (1 - stockMarginPct / 100);
  const debtors = bs.debtors * (1 - debtorMarginPct / 100);
  return round2(stock + debtors);
}

export function fundFlow(
  currentOp: ReturnType<typeof enrichOperating>,
  currentBs: ReturnType<typeof enrichBalance>,
  previousBs: ReturnType<typeof enrichBalance>,
): FundFlowResult {
  const profit = Math.max(0, currentOp.profitAfterTax);
  const loss = Math.max(0, -currentOp.profitAfterTax);
  const dep = currentOp.depreciation;
  const capitalIncrease = Math.max(0, currentBs.capital - previousBs.capital);
  const capitalDecrease = Math.max(0, previousBs.capital - currentBs.capital);
  const termNow = currentBs.termLoans + currentBs.unsecuredLoans + currentBs.otherTermLiabilities;
  const termPrev = previousBs.termLoans + previousBs.unsecuredLoans + previousBs.otherTermLiabilities;
  const termIncrease = Math.max(0, termNow - termPrev);
  const termDecrease = Math.max(0, termPrev - termNow);
  const faIncrease = Math.max(0, currentBs.netBlock - previousBs.netBlock + currentOp.depreciation);
  const faDecrease = Math.max(0, previousBs.netBlock - currentBs.netBlock - 0);
  const otherNcaNow = currentBs.otherNonCurrentAssets + currentBs.intangibleAssets;
  const otherNcaPrev = previousBs.otherNonCurrentAssets + previousBs.intangibleAssets;
  const otherIncrease = Math.max(0, otherNcaNow - otherNcaPrev);
  const otherDecrease = Math.max(0, otherNcaPrev - otherNcaNow);

  const sources = round2(profit + dep + capitalIncrease + termIncrease + faDecrease + otherDecrease);
  const uses = round2(loss + capitalDecrease + termDecrease + faIncrease + otherIncrease + currentOp.drawings);
  const longTermSurplus = round2(sources - uses);
  const increaseInCurrentAssets = round2(currentBs.currentAssets - previousBs.currentAssets);
  const increaseInCurrentLiabilities = round2(
    currentBs.currentLiabilities - currentBs.bankBorrowings - (previousBs.currentLiabilities - previousBs.bankBorrowings),
  );
  const increaseInWorkingCapitalGap = round2(increaseInCurrentAssets - increaseInCurrentLiabilities);
  const increaseInBankBorrowings = round2(currentBs.bankBorrowings - previousBs.bankBorrowings);
  return {
    sources,
    uses,
    longTermSurplus,
    increaseInCurrentAssets,
    increaseInCurrentLiabilities,
    increaseInWorkingCapitalGap,
    increaseInBankBorrowings,
  };
}

export function yearChecks(
  op: ReturnType<typeof enrichOperating>,
  bs: ReturnType<typeof enrichBalance>,
  previous: { reserves: number; retained: number } | null,
  dscr: DscrResult,
  mpbf: MpbfResult,
  proposedCc: number,
): CheckResult[] {
  const checks: CheckResult[] = [
    {
      id: "balance",
      label: "Balance sheet tallies",
      ok: Math.abs(bs.difference) < 0.05,
      detail: Math.abs(bs.difference) < 0.05 ? "Assets equal liabilities." : `Difference ${bs.difference.toFixed(2)}.`,
    },
    {
      id: "stock",
      label: "Closing stock matches inventory",
      ok: Math.abs(op.closingStock - bs.inventory) < 0.05,
      detail: `P&L closing stock ${op.closingStock.toFixed(2)}, inventory ${bs.inventory.toFixed(2)}.`,
    },
    {
      id: "current-ratio",
      label: "Current ratio at least 1.33",
      ok: (bs.currentLiabilities === 0 ? 99 : bs.currentAssets / bs.currentLiabilities) >= 1.33,
      detail: bs.currentLiabilities ? (bs.currentAssets / bs.currentLiabilities).toFixed(2) : "No current liabilities.",
    },
  ];

  if (previous) {
    const reserveMove = round2(bs.reserves - previous.reserves);
    checks.push({
      id: "reserves",
      label: "Reserve movement matches retained profit",
      ok: Math.abs(reserveMove - previous.retained) < 0.1,
      detail: `Reserves moved ${reserveMove.toFixed(2)}; retained profit ${previous.retained.toFixed(2)}.`,
    });
  }

  if (dscr.dscr !== null) {
    checks.push({
      id: "dscr",
      label: "DSCR at least 1.50",
      ok: dscr.dscr >= 1.5,
      detail: `DSCR ${dscr.dscr.toFixed(2)}.`,
    });
  }

  if (proposedCc > 0) {
    checks.push({
      id: "mpbf",
      label: "Cash credit within Method II MPBF",
      ok: bs.bankBorrowings <= mpbf.assessed + 0.05,
      detail: `Borrowing ${bs.bankBorrowings.toFixed(2)}, Method II MPBF ${mpbf.assessed.toFixed(2)}.`,
    });
    checks.push({
      id: "proposed-mpbf",
      label: "Proposed limit within Method II MPBF",
      ok: proposedCc <= mpbf.assessed + 0.05,
      detail: `Proposed ${proposedCc.toFixed(2)}, Method II MPBF ${mpbf.assessed.toFixed(2)}.`,
    });
    checks.push({
      id: "cc-limit",
      label: "Cash credit within proposed limit",
      ok: bs.bankBorrowings <= proposedCc + 0.05,
      detail: `Borrowing ${bs.bankBorrowings.toFixed(2)}, proposed limit ${proposedCc.toFixed(2)}.`,
    });
  }

  return checks;
}
