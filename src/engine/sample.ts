import { emptyBalance, emptyOperating } from "./calculate";
import type { Project, YearActual } from "./types";

function actual(
  operating: YearActual["operating"],
  balance: YearActual["balance"],
): YearActual {
  return { operating, balance };
}

export function createBlankProject(): Project {
  return {
    id: crypto.randomUUID(),
    updatedAt: new Date().toISOString(),
    firmName: "",
    companyName: "",
    address: "",
    constitution: "proprietorship",
    businessType: "trading",
    bank: "",
    loanPurpose: "Working capital",
    unit: "lakhs",
    firstYearEnd: "2025-03-31",
    actualYears: 2,
    futureYears: 5,
    actuals: [0, 1].map(() => ({ operating: emptyOperating(), balance: emptyBalance() })),
    assumptions: {
      salesGrowthPct: 12,
      materialPct: 62,
      powerPct: 2,
      labourPct: 5,
      otherDirectPct: 2,
      sgaPct: 6,
      otherIncomePct: 0.4,
      debtorDays: 45,
      inventoryDays: 40,
      creditorDays: 35,
      cashDays: 12,
      otherCaPct: 2,
      otherClPct: 2,
      taxRatePct: 20,
      drawingsPctOfPat: 10,
      ccRatePct: 11,
      proposedCcLimit: 0,
      unsecuredInterestPct: 0,
      fallbackDepRatePct: 10,
    },
    loans: [],
    assets: [],
    drawingPower: { stockMarginPct: 25, debtorMarginPct: 40 },
  };
}

export function createSampleProject(): Project {
  const project = createBlankProject();
  project.firmName = "Sample & Co.";
  project.companyName = "Meera Engineering Works";
  project.address = "Peenya Industrial Area, Bengaluru";
  project.constitution = "partnership";
  project.businessType = "manufacturing";
  project.bank = "Canara Bank, Peenya";
  project.loanPurpose = "CC enhancement and machinery term loan";
  project.firstYearEnd = "2025-03-31";
  project.actualYears = 2;
  project.futureYears = 5;
  project.assumptions = {
    ...project.assumptions,
    salesGrowthPct: 12,
    materialPct: 62,
    powerPct: 2.4,
    labourPct: 5,
    otherDirectPct: 1.8,
    sgaPct: 6,
    otherIncomePct: 0.4,
    debtorDays: 96,
    inventoryDays: 78,
    creditorDays: 36,
    cashDays: 14,
    otherCaPct: 2.4,
    otherClPct: 2.2,
    taxRatePct: 30,
    drawingsPctOfPat: 40,
    ccRatePct: 11,
    proposedCcLimit: 127,
    unsecuredInterestPct: 0,
  };
  project.actuals = [
    actual(
      {
        netSales: 420,
        rawMaterial: 260,
        powerFuel: 11,
        directLabour: 22,
        otherDirect: 7,
        openingStock: 54,
        closingStock: 64.11,
        depreciation: 16,
        sellingAdmin: 25,
        interest: 15,
        otherIncome: 1.5,
        tax: 22.68,
        drawings: 7.94,
      },
      {
        cash: 16.11,
        debtors: 110.47,
        inventory: 64.11,
        otherCurrentAssets: 10.08,
        grossBlock: 200,
        accumulatedDepreciation: 52,
        otherNonCurrentAssets: 4,
        intangibleAssets: 0,
        bankBorrowings: 99,
        creditors: 25.64,
        otherCurrentLiabilities: 9.24,
        currentMaturityTermLoan: 14,
        termLoans: 50,
        unsecuredLoans: 28,
        otherTermLiabilities: 0,
        capital: 40,
        reserves: 86.89,
      },
    ),
    actual(
      {
        netSales: 480,
        rawMaterial: 298,
        powerFuel: 12,
        directLabour: 24,
        otherDirect: 8,
        openingStock: 64.11,
        closingStock: 73.08,
        depreciation: 18,
        sellingAdmin: 28,
        interest: 16.5,
        otherIncome: 2,
        tax: 25.94,
        drawings: 9.08,
      },
      {
        cash: 18.41,
        debtors: 126.25,
        inventory: 73.08,
        otherCurrentAssets: 11.52,
        grossBlock: 250,
        accumulatedDepreciation: 80,
        otherNonCurrentAssets: 18,
        intangibleAssets: 0,
        bankBorrowings: 113,
        creditors: 29.39,
        otherCurrentLiabilities: 10.56,
        currentMaturityTermLoan: 16,
        termLoans: 48,
        unsecuredLoans: 21.97,
        otherTermLiabilities: 0,
        capital: 40,
        reserves: 138.34,
      },
    ),
  ];
  project.loans = [
    {
      id: "tl-existing",
      name: "Existing machinery loan",
      lender: "Canara Bank",
      openingPrincipal: 64,
      annualRatePct: 11,
      remainingMonths: 60,
      moratoriumMonths: 0,
      method: "reducing",
      startDate: "2026-04-01",
    },
    {
      id: "tl-new",
      name: "Proposed machinery loan",
      lender: "Canara Bank",
      openingPrincipal: 40,
      annualRatePct: 12,
      remainingMonths: 60,
      moratoriumMonths: 3,
      method: "emi",
      startDate: "2026-08-01",
    },
  ];
  project.assets = [
    {
      id: "pm",
      name: "Plant and machinery",
      method: "wdv",
      ratePct: 15,
      openingWdv: 120,
      openingGross: 180,
      additions: [{ yearOffset: 0, amount: 40, usedUnder180Days: false }],
    },
    {
      id: "bldg",
      name: "Factory building",
      method: "wdv",
      ratePct: 10,
      openingWdv: 50,
      openingGross: 70,
      additions: [],
    },
  ];
  return project;
}
