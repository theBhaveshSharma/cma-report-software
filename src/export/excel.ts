import ExcelJS from "exceljs";
import { unitLabel } from "../format";
import type { ComputedReport, Project } from "../engine/types";

function header(sheet: ExcelJS.Worksheet, title: string, project: Project, report: ComputedReport) {
  sheet.addRow([title]);
  sheet.addRow([project.companyName || "Untitled borrower", project.address, project.bank]);
  sheet.addRow([`Amounts in ${unitLabel(project.unit)}`]);
  sheet.addRow(["Particulars", ...report.years.map((year) => `${year.label} (${year.kind})`)]);
  sheet.getRow(1).font = { bold: true, size: 14 };
  sheet.getRow(4).font = { bold: true };
}

function line(sheet: ExcelJS.Worksheet, label: string, values: Array<number | string | null>) {
  sheet.addRow([label, ...values.map((value) => (value === null ? "—" : value))]);
}

export async function downloadWorkbook(project: Project, report: ComputedReport) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = project.firmName || "CMA Desk";
  workbook.created = new Date();

  const cover = workbook.addWorksheet("Form I");
  cover.addRow(["FORM I — BORROWER AND LIMITS"]);
  cover.addRow(["Name of business", project.companyName]);
  cover.addRow(["Constitution", project.constitution]);
  cover.addRow(["Line of activity", project.businessType]);
  cover.addRow(["Bank and branch", project.bank]);
  cover.addRow(["Purpose", project.loanPurpose]);
  cover.addRow(["Amounts in", unitLabel(project.unit)]);
  cover.addRow(["Proposed cash credit", project.assumptions.proposedCcLimit]);
  cover.addRow([]);
  cover.addRow(["Year", "Kind", "Net sales", "PAT", "Current ratio", "Method II MPBF", "DSCR"]);
  for (const year of report.years) {
    cover.addRow([
      year.label,
      year.kind,
      year.operating.netSales,
      year.operating.profitAfterTax,
      year.ratios.currentRatio,
      year.mpbf.methodII,
      year.dscr.dscr,
    ]);
  }

  const form2 = workbook.addWorksheet("Form II");
  header(form2, "FORM II — OPERATING STATEMENT", project, report);
  const opRows: Array<[string, (year: ComputedReport["years"][number]) => number]> = [
    ["Net sales", (y) => y.operating.netSales],
    ["Opening stock", (y) => y.operating.openingStock],
    ["Raw material / purchases", (y) => y.operating.rawMaterial],
    ["Power and fuel", (y) => y.operating.powerFuel],
    ["Direct labour", (y) => y.operating.directLabour],
    ["Other direct expenses", (y) => y.operating.otherDirect],
    ["Depreciation", (y) => y.operating.depreciation],
    ["Closing stock", (y) => y.operating.closingStock],
    ["Cost of sales", (y) => y.operating.costOfSales],
    ["Gross profit", (y) => y.operating.grossProfit],
    ["Selling and administrative expenses", (y) => y.operating.sellingAdmin],
    ["Operating profit before interest", (y) => y.operating.operatingProfit],
    ["Interest", (y) => y.operating.interest],
    ["Other income", (y) => y.operating.otherIncome],
    ["Profit before tax", (y) => y.operating.profitBeforeTax],
    ["Tax", (y) => y.operating.tax],
    ["Profit after tax", (y) => y.operating.profitAfterTax],
    ["Drawings / dividend", (y) => y.operating.drawings],
    ["Retained profit", (y) => y.operating.retainedProfit],
  ];
  for (const [label, read] of opRows) line(form2, label, report.years.map(read));

  const form3 = workbook.addWorksheet("Form III");
  header(form3, "FORM III — BALANCE SHEET", project, report);
  const bsRows: Array<[string, (year: ComputedReport["years"][number]) => number]> = [
    ["Cash and bank", (y) => y.balance.cash],
    ["Debtors", (y) => y.balance.debtors],
    ["Inventory", (y) => y.balance.inventory],
    ["Other current assets", (y) => y.balance.otherCurrentAssets],
    ["Total current assets", (y) => y.balance.currentAssets],
    ["Gross block", (y) => y.balance.grossBlock],
    ["Accumulated depreciation", (y) => y.balance.accumulatedDepreciation],
    ["Net block", (y) => y.balance.netBlock],
    ["Other non-current assets", (y) => y.balance.otherNonCurrentAssets],
    ["Intangible assets", (y) => y.balance.intangibleAssets],
    ["Total assets", (y) => y.balance.totalAssets],
    ["Bank borrowings", (y) => y.balance.bankBorrowings],
    ["Creditors", (y) => y.balance.creditors],
    ["Other current liabilities", (y) => y.balance.otherCurrentLiabilities],
    ["Term loan due within a year", (y) => y.balance.currentMaturityTermLoan],
    ["Total current liabilities", (y) => y.balance.currentLiabilities],
    ["Term loans", (y) => y.balance.termLoans],
    ["Unsecured loans", (y) => y.balance.unsecuredLoans],
    ["Other term liabilities", (y) => y.balance.otherTermLiabilities],
    ["Capital", (y) => y.balance.capital],
    ["Reserves", (y) => y.balance.reserves],
    ["Total liabilities", (y) => y.balance.totalLiabilities],
    ["Difference", (y) => y.balance.difference],
  ];
  for (const [label, read] of bsRows) line(form3, label, report.years.map(read));

  const form4 = workbook.addWorksheet("Form IV");
  header(form4, "FORM IV — CURRENT ASSETS AND LIABILITIES", project, report);
  line(form4, "Inventory", report.years.map((y) => y.balance.inventory));
  line(form4, "Inventory holding days", report.years.map((y) => y.ratios.inventoryDays));
  line(form4, "Debtors", report.years.map((y) => y.balance.debtors));
  line(form4, "Debtor days", report.years.map((y) => y.ratios.debtorDays));
  line(form4, "Creditors", report.years.map((y) => y.balance.creditors));
  line(form4, "Creditor days", report.years.map((y) => y.ratios.creditorDays));
  line(form4, "Cash and bank", report.years.map((y) => y.balance.cash));
  line(form4, "Other current assets", report.years.map((y) => y.balance.otherCurrentAssets));
  line(form4, "Total current assets", report.years.map((y) => y.balance.currentAssets));
  line(form4, "Other current liabilities, excluding bank borrowing", report.years.map((y) => y.mpbf.otherCurrentLiabilities));

  const form5 = workbook.addWorksheet("Form V");
  header(form5, "FORM V — MPBF", project, report);
  line(form5, "Total current assets", report.years.map((y) => y.mpbf.currentAssets));
  line(form5, "Other current liabilities", report.years.map((y) => y.mpbf.otherCurrentLiabilities));
  line(form5, "Working capital gap", report.years.map((y) => y.mpbf.workingCapitalGap));
  line(form5, "Net working capital", report.years.map((y) => y.mpbf.netWorkingCapital));
  line(form5, "Method I margin, 25% of gap", report.years.map((y) => y.mpbf.methodIMargin));
  line(form5, "MPBF Method I", report.years.map((y) => y.mpbf.methodI));
  line(form5, "Method II margin, 25% of current assets", report.years.map((y) => y.mpbf.methodIIMargin));
  line(form5, "MPBF Method II", report.years.map((y) => y.mpbf.methodII));
  line(form5, "Gap less net working capital", report.years.map((y) => y.mpbf.gapLessNwc));
  line(form5, "Nayak need, 25% of net sales", report.years.map((y) => y.mpbf.nayakNeed));
  line(form5, "Nayak margin, 5% of net sales", report.years.map((y) => y.mpbf.nayakMargin));
  line(form5, "MPBF Nayak, 20% of net sales", report.years.map((y) => y.mpbf.nayak));
  line(form5, "Drawing power", report.years.map((y) => y.drawingPower));
  line(form5, "Bank borrowings", report.years.map((y) => y.balance.bankBorrowings));

  const form6 = workbook.addWorksheet("Form VI");
  header(form6, "FORM VI — FUND FLOW", project, report);
  line(form6, "Sources", report.years.map((y) => y.fundFlow?.sources ?? null));
  line(form6, "Uses", report.years.map((y) => y.fundFlow?.uses ?? null));
  line(form6, "Long-term surplus / (deficit)", report.years.map((y) => y.fundFlow?.longTermSurplus ?? null));
  line(form6, "Increase / (decrease) in current assets", report.years.map((y) => y.fundFlow?.increaseInCurrentAssets ?? null));
  line(form6, "Increase / (decrease) in current liabilities other than bank borrowing", report.years.map((y) => y.fundFlow?.increaseInCurrentLiabilities ?? null));
  line(form6, "Increase / (decrease) in working capital gap", report.years.map((y) => y.fundFlow?.increaseInWorkingCapitalGap ?? null));
  line(form6, "Increase / (decrease) in bank borrowings", report.years.map((y) => y.fundFlow?.increaseInBankBorrowings ?? null));

  const ratios = workbook.addWorksheet("Ratios");
  header(ratios, "FINANCIAL RATIOS", project, report);
  line(ratios, "Current ratio", report.years.map((y) => y.ratios.currentRatio));
  line(ratios, "TOL / TNW", report.years.map((y) => y.ratios.tolTnw));
  line(ratios, "Net profit margin %", report.years.map((y) => y.ratios.netProfitMargin));
  line(ratios, "Interest cover", report.years.map((y) => y.ratios.interestCover));
  line(ratios, "Debtor days", report.years.map((y) => y.ratios.debtorDays));
  line(ratios, "Inventory days", report.years.map((y) => y.ratios.inventoryDays));
  line(ratios, "Creditor days", report.years.map((y) => y.ratios.creditorDays));

  const dscr = workbook.addWorksheet("DSCR");
  header(dscr, "DSCR STATEMENT", project, report);
  line(dscr, "Profit after tax", report.years.map((y) => y.dscr.pat));
  line(dscr, "Depreciation", report.years.map((y) => y.dscr.depreciation));
  line(dscr, "Term loan interest", report.years.map((y) => y.dscr.termInterest));
  line(dscr, "Numerator", report.years.map((y) => y.dscr.numerator));
  line(dscr, "Principal repayment", report.years.map((y) => y.dscr.principal));
  line(dscr, "Debt service", report.years.map((y) => y.dscr.denominator));
  line(dscr, "DSCR", report.years.map((y) => y.dscr.dscr));

  const schedule = workbook.addWorksheet("Repayment");
  schedule.addRow(["Loan", "Month", "Opening", "Interest", "Principal", "Closing"]);
  for (const row of report.schedule) {
    schedule.addRow([row.loanName, row.month, row.opening, row.interest, row.principal, row.closing]);
  }

  const checks = workbook.addWorksheet("Checks");
  checks.addRow(["Year", "Check", "Result", "Detail"]);
  for (const year of report.years) {
    for (const check of year.checks) {
      checks.addRow([year.label, check.label, check.ok ? "OK" : "Review", check.detail]);
    }
  }

  for (const sheet of workbook.worksheets) {
    sheet.columns.forEach((column) => {
      column.width = 28;
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safe = (project.companyName || "cma-report").replace(/[^\w.-]+/g, "-");
  link.href = url;
  link.download = `${safe}-cma.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
