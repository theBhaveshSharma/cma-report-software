# CMA Desk

First version of a browser tool for preparing Credit Monitoring Arrangement data for Indian bank loan files.

## Run

```bash
npm install
npm run dev
```

Open the local URL Vite prints. Use **Open sample company** to see a finished pack, or **New CMA** for a blank client. A blank client moves through particulars, actual accounts, facilities, assumptions, then review and export. A saved client reopens on the first unfinished step.

The hosted copy is at https://thebhaveshsharma.github.io/cma-report-software/. Each browser keeps its own saved clients. Figures are not uploaded to a server.

## What this version does

- Saves each client in the browser and remembers the open step
- Takes actual operating figures and a CMA-style balance sheet, and holds the year until it balances and closing stock matches inventory
- Builds term-loan schedules by reducing balance or EMI, with moratorium
- Depreciates asset blocks on WDV or SLM, including a half-year addition
- Can fill projection assumptions from the last actual year, then projects later years from growth, cost ratios, holding days, tax and drawings
- Holds projected cash at the minimum days of sales, repays cash credit with surplus cash, and raises cash credit if the floor cannot be met
- Shows Forms I to VI, Method I, Method II and Nayak MPBF, drawing power, ratios, DSCR and a checks list
- Exports an Excel workbook and prints a PDF pack from the review step

Amounts use the unit chosen on the company screen. The sample is in rupees lakh.

## What it does not do yet

Login, payments, AI reading of a PDF, Word export, and a CA seal workflow are outside this first version. A generated CMA is a working paper. The bank and the signing professional still review it.

## Tests

```bash
npm test
```
