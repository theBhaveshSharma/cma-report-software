import { openingNetBlock } from "./engine/depreciation";
import { addYears, round2, yearLabel } from "./engine/money";
import { enrichBalance, enrichOperating } from "./engine/statements";
import type { Assumptions, ComputedReport, Project, YearActual } from "./engine/types";

export type StepId = "particulars" | "actuals" | "facilities" | "assumptions" | "review";
export type ReportTab =
  | "overview"
  | "form1"
  | "checks"
  | "form2"
  | "form3"
  | "form4"
  | "form5"
  | "form6"
  | "ratios"
  | "dscr"
  | "schedule";

export const STEPS: { id: StepId; label: string; hint: string }[] = [
  { id: "particulars", label: "Particulars", hint: "Borrower, bank and year plan" },
  { id: "actuals", label: "Actual accounts", hint: "Audited years that balance" },
  { id: "facilities", label: "Facilities", hint: "Loans, assets and drawing power" },
  { id: "assumptions", label: "Assumptions", hint: "Projection basis" },
  { id: "review", label: "Review and export", hint: "Forms, checks and the bank pack" },
];

export const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "form1", label: "Form I" },
  { id: "checks", label: "Checks" },
  { id: "form2", label: "Form II" },
  { id: "form3", label: "Form III" },
  { id: "form4", label: "Form IV" },
  { id: "form5", label: "Form V" },
  { id: "form6", label: "Form VI" },
  { id: "ratios", label: "Ratios" },
  { id: "dscr", label: "DSCR" },
  { id: "schedule", label: "Schedule" },
];

const BALANCE_TOLERANCE = 0.05;

export function actualYearEnds(project: Project): string[] {
  return Array.from({ length: project.actualYears }, (_, index) => addYears(project.firstYearEnd, index));
}

export function actualYearTitle(project: Project, index: number): string {
  return `Actual ${index + 1} · ${yearLabel(actualYearEnds(project)[index] ?? project.firstYearEnd)}`;
}

export function yearBalance(actual: YearActual) {
  return enrichBalance(actual.balance);
}

export function yearOperating(actual: YearActual) {
  return enrichOperating(actual.operating);
}

export function stockMatches(actual: YearActual): boolean {
  return Math.abs(actual.operating.closingStock - actual.balance.inventory) < BALANCE_TOLERANCE;
}

export function yearBalances(actual: YearActual): boolean {
  return Math.abs(yearBalance(actual).difference) < BALANCE_TOLERANCE;
}

export function particularsIssues(project: Project): string[] {
  const issues: string[] = [];
  if (!project.companyName.trim()) issues.push("Enter the borrower name.");
  if (!project.bank.trim()) issues.push("Enter the bank and branch.");
  if (!project.firstYearEnd) issues.push("Set the first actual year end.");
  return issues;
}

export function actualYearIssues(actual: YearActual, index: number): string[] {
  const issues: string[] = [];
  if (actual.operating.netSales <= 0) issues.push(`Actual ${index + 1} needs net sales.`);
  if (!yearBalances(actual)) {
    issues.push(`Actual ${index + 1} is out of balance by ${yearBalance(actual).difference.toFixed(2)}.`);
  }
  if (!stockMatches(actual)) issues.push(`Actual ${index + 1} closing stock and inventory differ.`);
  return issues;
}

export function actualsIssues(project: Project): string[] {
  return project.actuals.flatMap((actual, index) => actualYearIssues(actual, index));
}

export function firstIncompleteActual(project: Project): number {
  const index = project.actuals.findIndex((actual, yearIndex) => actualYearIssues(actual, yearIndex).length > 0);
  return index === -1 ? Math.max(0, project.actualYears - 1) : index;
}

export function facilitiesIssues(project: Project): string[] {
  if (project.assets.length === 0) return [];
  const last = project.actuals[project.actualYears - 1];
  if (!last) return ["Enter the last actual year before the asset schedule."];
  const lastNet = yearBalance(last).netBlock;
  const opening = openingNetBlock(project.assets);
  if (Math.abs(opening - lastNet) >= BALANCE_TOLERANCE) {
    return [`Asset opening WDV is ${opening.toFixed(2)}; last actual net block is ${lastNet.toFixed(2)}.`];
  }
  return [];
}

export function assumptionsIssues(project: Project): string[] {
  if (project.assumptions.proposedCcLimit <= 0) return ["Set the proposed cash credit limit."];
  return [];
}

export function stepIssues(project: Project, step: StepId): string[] {
  if (step === "particulars") return particularsIssues(project);
  if (step === "actuals") return actualsIssues(project);
  if (step === "facilities") return facilitiesIssues(project);
  if (step === "assumptions") return assumptionsIssues(project);
  return [
    ...particularsIssues(project),
    ...actualsIssues(project),
    ...facilitiesIssues(project),
    ...assumptionsIssues(project),
  ];
}

export function stepReady(project: Project, step: StepId): boolean {
  return stepIssues(project, step).length === 0;
}

export function resumeStep(project: Project): StepId {
  if (!stepReady(project, "particulars")) return "particulars";
  if (!stepReady(project, "actuals")) return "actuals";
  if (!stepReady(project, "facilities")) return "facilities";
  if (!stepReady(project, "assumptions")) return "assumptions";
  return "review";
}

export function nextStep(step: StepId): StepId | null {
  const index = STEPS.findIndex((item) => item.id === step);
  return STEPS[index + 1]?.id ?? null;
}

export function previousStep(step: StepId): StepId | null {
  const index = STEPS.findIndex((item) => item.id === step);
  return STEPS[index - 1]?.id ?? null;
}

export function reviewCount(report: ComputedReport): number {
  return report.years.reduce((sum, year) => sum + year.checks.filter((check) => !check.ok).length, 0);
}

export function deskStatus(project: Project, report: ComputedReport): string {
  if (!project.companyName.trim()) return "Untitled borrower";
  const missing = stepIssues(project, "review");
  if (missing.length) return missing[0];
  const open = reviewCount(report);
  if (open) return `${open} check${open === 1 ? "" : "s"} to review`;
  return "Ready to export";
}

function pct(value: number, base: number): number {
  if (!base) return 0;
  return round2((value / base) * 100);
}

function days(value: number, base: number): number {
  if (!base) return 0;
  return round2((value / base) * 365);
}

export function assumptionsFromLastActual(project: Project): Assumptions {
  const last = project.actuals[project.actualYears - 1];
  const operating = last.operating;
  const balance = last.balance;
  const sales = operating.netSales;
  const earned = enrichOperating(operating);
  const consumption = operating.rawMaterial + operating.powerFuel + operating.directLabour + operating.otherDirect;
  return {
    ...project.assumptions,
    materialPct: pct(operating.rawMaterial, sales),
    powerPct: pct(operating.powerFuel, sales),
    labourPct: pct(operating.directLabour, sales),
    otherDirectPct: pct(operating.otherDirect, sales),
    sgaPct: pct(operating.sellingAdmin, sales),
    otherIncomePct: pct(operating.otherIncome, sales),
    debtorDays: days(balance.debtors, sales),
    inventoryDays: days(balance.inventory, Math.max(consumption, operating.rawMaterial)),
    creditorDays: days(balance.creditors, operating.rawMaterial),
    cashDays: days(balance.cash, sales),
    otherCaPct: pct(balance.otherCurrentAssets, sales),
    otherClPct: pct(balance.otherCurrentLiabilities, sales),
    taxRatePct: earned.profitBeforeTax > 0 ? pct(operating.tax, earned.profitBeforeTax) : project.assumptions.taxRatePct,
    drawingsPctOfPat:
      earned.profitAfterTax > 0 ? pct(operating.drawings, earned.profitAfterTax) : project.assumptions.drawingsPctOfPat,
    proposedCcLimit: project.assumptions.proposedCcLimit || balance.bankBorrowings,
  };
}

export function cloneProject(project: Project): Project {
  return {
    ...structuredClone(project),
    id: crypto.randomUUID(),
    companyName: project.companyName.trim() ? `${project.companyName.trim()} (copy)` : "",
    updatedAt: new Date().toISOString(),
  };
}
