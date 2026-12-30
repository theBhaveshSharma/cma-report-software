export type Constitution = "proprietorship" | "partnership" | "llp" | "company";
export type BusinessType = "manufacturing" | "trading" | "service";
export type AmountUnit = "lakhs" | "crores" | "actual";
export type LoanMethod = "emi" | "reducing";
export type DepMethod = "wdv" | "slm";
export type YearKind = "Actual" | "Estimated" | "Projected";

export interface OperatingFigures {
  netSales: number;
  rawMaterial: number;
  powerFuel: number;
  directLabour: number;
  otherDirect: number;
  openingStock: number;
  closingStock: number;
  depreciation: number;
  sellingAdmin: number;
  interest: number;
  otherIncome: number;
  tax: number;
  drawings: number;
}

export interface BalanceFigures {
  cash: number;
  debtors: number;
  inventory: number;
  otherCurrentAssets: number;
  grossBlock: number;
  accumulatedDepreciation: number;
  otherNonCurrentAssets: number;
  intangibleAssets: number;
  bankBorrowings: number;
  creditors: number;
  otherCurrentLiabilities: number;
  currentMaturityTermLoan: number;
  termLoans: number;
  unsecuredLoans: number;
  otherTermLiabilities: number;
  capital: number;
  reserves: number;
}

export interface YearActual {
  operating: OperatingFigures;
  balance: BalanceFigures;
}

export interface TermLoan {
  id: string;
  name: string;
  lender: string;
  openingPrincipal: number;
  annualRatePct: number;
  remainingMonths: number;
  moratoriumMonths: number;
  method: LoanMethod;
  startDate: string;
}

export interface AssetBlock {
  id: string;
  name: string;
  method: DepMethod;
  ratePct: number;
  openingWdv: number;
  openingGross: number;
  additions: { yearOffset: number; amount: number; usedUnder180Days: boolean }[];
}

export interface Assumptions {
  salesGrowthPct: number;
  materialPct: number;
  powerPct: number;
  labourPct: number;
  otherDirectPct: number;
  sgaPct: number;
  otherIncomePct: number;
  debtorDays: number;
  inventoryDays: number;
  creditorDays: number;
  cashDays: number;
  otherCaPct: number;
  otherClPct: number;
  taxRatePct: number;
  drawingsPctOfPat: number;
  ccRatePct: number;
  proposedCcLimit: number;
  unsecuredInterestPct: number;
  fallbackDepRatePct: number;
}

export interface DrawingPower {
  stockMarginPct: number;
  debtorMarginPct: number;
}

export interface Project {
  id: string;
  updatedAt: string;
  firmName: string;
  companyName: string;
  address: string;
  constitution: Constitution;
  businessType: BusinessType;
  bank: string;
  loanPurpose: string;
  unit: AmountUnit;
  firstYearEnd: string;
  actualYears: number;
  futureYears: number;
  actuals: YearActual[];
  assumptions: Assumptions;
  loans: TermLoan[];
  assets: AssetBlock[];
  drawingPower: DrawingPower;
}

export interface MpbfResult {
  currentAssets: number;
  otherCurrentLiabilities: number;
  workingCapitalGap: number;
  netWorkingCapital: number;
  methodIMargin: number;
  methodI: number;
  methodIIMargin: number;
  methodII: number;
  nayakNeed: number;
  nayakMargin: number;
  nayak: number;
  gapLessNwc: number;
  assessed: number;
}

export interface RatioResult {
  currentRatio: number | null;
  tol: number;
  tnw: number;
  tolTnw: number | null;
  netProfitMargin: number | null;
  debtorDays: number | null;
  inventoryDays: number | null;
  creditorDays: number | null;
  interestCover: number | null;
}

export interface DscrResult {
  pat: number;
  depreciation: number;
  termInterest: number;
  principal: number;
  numerator: number;
  denominator: number;
  dscr: number | null;
}

export interface FundFlowResult {
  sources: number;
  uses: number;
  longTermSurplus: number;
  increaseInCurrentAssets: number;
  increaseInCurrentLiabilities: number;
  increaseInWorkingCapitalGap: number;
  increaseInBankBorrowings: number;
}

export interface CheckResult {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface MonthRow {
  loanId: string;
  loanName: string;
  month: string;
  opening: number;
  interest: number;
  principal: number;
  closing: number;
}

export interface ComputedYear {
  yearEnd: string;
  label: string;
  kind: YearKind;
  operating: OperatingFigures & {
    costOfSales: number;
    grossProfit: number;
    operatingProfit: number;
    profitBeforeTax: number;
    profitAfterTax: number;
    retainedProfit: number;
  };
  balance: BalanceFigures & {
    netBlock: number;
    currentAssets: number;
    currentLiabilities: number;
    totalAssets: number;
    totalLiabilities: number;
    difference: number;
  };
  termInterest: number;
  termPrincipal: number;
  ccInterest: number;
  mpbf: MpbfResult;
  ratios: RatioResult;
  dscr: DscrResult;
  drawingPower: number;
  fundFlow: FundFlowResult | null;
  checks: CheckResult[];
}

export interface ComputedReport {
  years: ComputedYear[];
  schedule: MonthRow[];
  averageDscr: number | null;
}
