import { openingNetBlock } from "./engine/depreciation";
import { calculateReport } from "./engine/calculate";
import type {
  AmountUnit,
  AssetBlock,
  BalanceFigures,
  BusinessType,
  Constitution,
  OperatingFigures,
  Project,
  TermLoan,
} from "./engine/types";
import {
  actualYearTitle,
  assumptionsFromLastActual,
  deskStatus,
  facilitiesIssues,
  firstIncompleteActual,
  particularsIssues,
  REPORT_TABS,
  reviewCount,
  STEPS,
  stepIssues,
  stockMatches,
  yearBalance,
  yearBalances,
  yearOperating,
  type ReportTab,
  type StepId,
} from "./flow";
import { money, ratioText, unitLabel } from "./format";

const OP_FIELDS: { key: keyof OperatingFigures; label: string }[] = [
  { key: "netSales", label: "Net sales" },
  { key: "rawMaterial", label: "Raw material / purchases" },
  { key: "powerFuel", label: "Power and fuel" },
  { key: "directLabour", label: "Direct labour" },
  { key: "otherDirect", label: "Other direct expenses" },
  { key: "openingStock", label: "Opening stock" },
  { key: "closingStock", label: "Closing stock" },
  { key: "depreciation", label: "Depreciation" },
  { key: "sellingAdmin", label: "Selling and admin" },
  { key: "interest", label: "Interest" },
  { key: "otherIncome", label: "Other income" },
  { key: "tax", label: "Tax" },
  { key: "drawings", label: "Drawings / dividend" },
];

const BS_FIELDS: { key: keyof BalanceFigures; label: string }[] = [
  { key: "cash", label: "Cash and bank" },
  { key: "debtors", label: "Debtors" },
  { key: "inventory", label: "Inventory" },
  { key: "otherCurrentAssets", label: "Other current assets" },
  { key: "grossBlock", label: "Gross block" },
  { key: "accumulatedDepreciation", label: "Accumulated depreciation" },
  { key: "otherNonCurrentAssets", label: "Other non-current assets" },
  { key: "intangibleAssets", label: "Intangible assets" },
  { key: "bankBorrowings", label: "Bank borrowings / CC" },
  { key: "creditors", label: "Creditors" },
  { key: "otherCurrentLiabilities", label: "Other current liabilities" },
  { key: "currentMaturityTermLoan", label: "Term loan due within a year" },
  { key: "termLoans", label: "Term loans, excluding current maturity" },
  { key: "unsecuredLoans", label: "Unsecured loans" },
  { key: "otherTermLiabilities", label: "Other term liabilities" },
  { key: "capital", label: "Capital" },
  { key: "reserves", label: "Reserves and surplus" },
];

export function Num({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        step="0.01"
        inputMode="decimal"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function FlowTrack({
  current,
  isReady,
  onSelect,
}: {
  current?: StepId;
  isReady?: (step: StepId) => boolean;
  onSelect?: (step: StepId) => void;
}) {
  return (
    <ol className="flow-track" aria-label="CMA preparation steps">
      {STEPS.map((item, index) => {
        const ready = Boolean(isReady?.(item.id));
        const state = current === item.id ? "current" : ready ? "done" : current ? "todo" : "preview";
        const body = (
          <>
            <span className="flow-num">{ready && current !== item.id ? "✓" : index + 1}</span>
            <span className="flow-copy">
              <strong>{item.label}</strong>
              <small>{ready && current ? "Ready" : item.hint}</small>
            </span>
          </>
        );
        return (
          <li key={item.id} className={state}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(item.id)} aria-current={current === item.id ? "step" : undefined}>
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Desk({
  projects,
  onNew,
  onSample,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  projects: Project[];
  onNew: () => void;
  onSample: () => void;
  onOpen: (project: Project) => void;
  onDuplicate: (project: Project) => void;
  onDelete: (project: Project) => void;
}) {
  const ordered = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="desk">
      <header className="desk-hero">
        <p className="eyebrow">CMA Desk</p>
        <h1>Prepare the bank CMA in the order the file is built.</h1>
        <p>
          Start with the borrower and the audited years. Then set facilities and projection assumptions.
          Review Forms I to VI, MPBF, DSCR and the checks before you export.
        </p>
        <FlowTrack />
        <div className="hero-actions">
          <button className="primary" onClick={onNew}>
            New CMA
          </button>
          <button onClick={onSample}>Open sample company</button>
        </div>
      </header>
      <section className="project-list">
        <h2>Saved clients</h2>
        {ordered.length === 0 ? (
          <p className="muted">No saved CMA yet. Projects stay in this browser.</p>
        ) : (
          <ul>
            {ordered.map((item) => {
              let status = "Open to continue";
              try {
                status = deskStatus(item, calculateReport(item));
              } catch {
                status = "Open to continue";
              }
              return (
                <li key={item.id}>
                  <button className="linkish" onClick={() => onOpen(item)}>
                    <strong>{item.companyName || "Untitled borrower"}</strong>
                    <span>
                      {item.bank || "Bank not set"} · {status}
                    </span>
                    <span>
                      Updated {new Date(item.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </button>
                  <div className="row-actions">
                    <button onClick={() => onOpen(item)}>Continue</button>
                    <button className="ghost" onClick={() => onDuplicate(item)}>
                      Duplicate
                    </button>
                    <button className="ghost" onClick={() => onDelete(item)}>
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ParticularsStep({
  project,
  onUpdate,
}: {
  project: Project;
  onUpdate: (patch: Partial<Project> | ((current: Project) => Project)) => void;
}) {
  const issues = particularsIssues(project);
  return (
    <section className="panel">
      <p className="lead">Form I starts here. Name the borrower, the bank and the years the pack will cover.</p>
      <IssueList issues={issues} />
      <div className="form-block">
      <h2>Practice and borrower</h2>
      <div className="grid">
        <label className="field">
          <span>Firm name on the report</span>
          <input value={project.firmName} onChange={(e) => onUpdate({ firmName: e.target.value })} />
        </label>
        <label className="field">
          <span>Borrower</span>
          <input value={project.companyName} onChange={(e) => onUpdate({ companyName: e.target.value })} />
        </label>
        <label className="field">
          <span>Address</span>
          <input value={project.address} onChange={(e) => onUpdate({ address: e.target.value })} />
        </label>
        <label className="field">
          <span>Constitution</span>
          <select
            value={project.constitution}
            onChange={(e) => onUpdate({ constitution: e.target.value as Constitution })}
          >
            <option value="proprietorship">Proprietorship</option>
            <option value="partnership">Partnership</option>
            <option value="llp">LLP</option>
            <option value="company">Company</option>
          </select>
        </label>
        <label className="field">
          <span>Business</span>
          <select
            value={project.businessType}
            onChange={(e) => onUpdate({ businessType: e.target.value as BusinessType })}
          >
            <option value="manufacturing">Manufacturing</option>
            <option value="trading">Trading</option>
            <option value="service">Service</option>
          </select>
        </label>
      </div>
      </div>
      <div className="form-block">
      <h2>Facility</h2>
      <div className="grid">
        <label className="field">
          <span>Bank and branch</span>
          <input value={project.bank} onChange={(e) => onUpdate({ bank: e.target.value })} />
        </label>
        <label className="field">
          <span>Purpose</span>
          <input value={project.loanPurpose} onChange={(e) => onUpdate({ loanPurpose: e.target.value })} />
        </label>
        <label className="field">
          <span>Unit</span>
          <select value={project.unit} onChange={(e) => onUpdate({ unit: e.target.value as AmountUnit })}>
            <option value="lakhs">Lakhs</option>
            <option value="crores">Crores</option>
            <option value="actual">Actual rupees</option>
          </select>
        </label>
      </div>
      <p className="muted">Enter every figure in {unitLabel(project.unit)}. Changing the unit does not convert amounts already typed.</p>
      </div>
      <div className="form-block">
      <h2>Year plan</h2>
      <div className="grid">
        <label className="field">
          <span>First actual year ended</span>
          <input
            type="date"
            value={project.firstYearEnd}
            onChange={(e) => onUpdate({ firstYearEnd: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Actual years</span>
          <select
            value={project.actualYears}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (next < project.actualYears && !window.confirm("Later actual years will be removed from this client.")) return;
              onUpdate({ actualYears: next });
            }}
          >
            {[1, 2, 3].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Estimated and projected years</span>
          <select value={project.futureYears} onChange={(e) => onUpdate({ futureYears: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">The first future year is marked Estimated. Later years are Projected.</p>
      </div>
    </section>
  );
}

export function ActualsStep({
  project,
  actualIndex,
  onIndex,
  onUpdate,
}: {
  project: Project;
  actualIndex: number;
  onIndex: (index: number) => void;
  onUpdate: (patch: (current: Project) => Project) => void;
}) {
  const index = Math.min(actualIndex, project.actuals.length - 1);
  const actual = project.actuals[index];
  const operating = yearOperating(actual);
  const balance = yearBalance(actual);
  const previous = index > 0 ? project.actuals[index - 1] : null;
  const balanced = yearBalances(actual);
  const stockOk = stockMatches(actual);

  function patchActual(next: Partial<{ operating: Partial<OperatingFigures>; balance: Partial<BalanceFigures> }>) {
    onUpdate((current) => {
      const actuals = current.actuals.map((row, rowIndex) =>
        rowIndex === index
          ? {
              operating: { ...row.operating, ...next.operating },
              balance: { ...row.balance, ...next.balance },
            }
          : row,
      );
      return { ...current, actuals };
    });
  }

  return (
    <section className="panel">
      <p className="lead">
        Enter each audited year before the projection. A year can move on only when sales are entered, the balance sheet
        ties, and closing stock matches inventory.
      </p>
      <div className="year-switch no-print">
        {project.actuals.map((row, rowIndex) => (
          <button
            key={rowIndex}
            className={index === rowIndex ? "active" : ""}
            onClick={() => onIndex(rowIndex)}
          >
            {actualYearTitle(project, rowIndex)}
            {yearBalances(row) && stockMatches(row) && row.operating.netSales > 0 ? " · ready" : " · open"}
          </button>
        ))}
      </div>
      <div className="live-totals">
        <article>
          <span>Profit after tax</span>
          <strong>{money(operating.profitAfterTax)}</strong>
        </article>
        <article>
          <span>Total assets</span>
          <strong>{money(balance.totalAssets)}</strong>
        </article>
        <article>
          <span>Total liabilities</span>
          <strong>{money(balance.totalLiabilities)}</strong>
        </article>
        <article>
          <span>Difference</span>
          <strong>{money(balance.difference)}</strong>
        </article>
      </div>
      <div className={`balance-banner ${balanced && stockOk && actual.operating.netSales > 0 ? "ok" : "bad"}`}>
        {actual.operating.netSales <= 0 ? "Enter net sales for this year. " : ""}
        {balanced ? "This year balances. " : `Assets and liabilities differ by ${money(balance.difference)}. `}
        {stockOk ? "Closing stock matches inventory." : "Closing stock and inventory should be the same figure."}
      </div>
      {previous && Math.abs(actual.operating.openingStock - previous.operating.closingStock) >= 0.05 ? (
        <div className="balance-banner bad">
          Opening stock is {money(actual.operating.openingStock)}. The previous year closed at{" "}
          {money(previous.operating.closingStock)}.
          <button
            className="inline-action"
            onClick={() => patchActual({ operating: { openingStock: previous.operating.closingStock } })}
          >
            Use previous closing stock
          </button>
        </div>
      ) : null}
      {!stockOk ? (
        <button className="inline-action" onClick={() => patchActual({ balance: { inventory: actual.operating.closingStock } })}>
          Copy closing stock to inventory
        </button>
      ) : null}
      <div className="split">
        <div>
          <h2>Operating statement</h2>
          {OP_FIELDS.map((field) => (
            <Num
              key={field.key}
              label={field.label}
              value={actual.operating[field.key]}
              onChange={(value) => patchActual({ operating: { [field.key]: value } })}
            />
          ))}
        </div>
        <div>
          <h2>Balance sheet</h2>
          {BS_FIELDS.map((field) => (
            <Num
              key={field.key}
              label={field.label}
              value={actual.balance[field.key]}
              onChange={(value) => patchActual({ balance: { [field.key]: value } })}
            />
          ))}
        </div>
      </div>
      <p className="muted">
        Year {index + 1} of {project.actualYears}.{" "}
        {project.actuals.every((row) => yearBalances(row) && stockMatches(row) && row.operating.netSales > 0)
          ? "Every audited year is ready."
          : `Next unfinished year is ${actualYearTitle(project, firstIncompleteActual(project))}.`}
      </p>
    </section>
  );
}

export function FacilitiesStep({
  project,
  onUpdate,
}: {
  project: Project;
  onUpdate: (patch: Partial<Project> | ((current: Project) => Project)) => void;
}) {
  const last = project.actuals[project.actualYears - 1];
  const lastNet = last ? yearBalance(last).netBlock : 0;
  const opening = openingNetBlock(project.assets);
  const issues = facilitiesIssues(project);
  return (
    <section className="panel">
      <p className="lead">
        Record term loans outstanding at the last actual year end, the fixed-asset blocks used for later depreciation,
        and the margins the bank uses for drawing power.
      </p>
      <IssueList issues={issues} />
      <h2>Term loans</h2>
      <p className="muted">Opening principal is the outstanding amount at the end of the last actual year. A pure working-capital file can continue with no term loan.</p>
      {project.loans.length === 0 ? <p className="empty">No term loan on this client yet.</p> : null}
      {project.loans.map((loan, index) => (
        <div className="card" key={loan.id}>
          <div className="grid">
            <label className="field">
              <span>Name</span>
              <input
                value={loan.name}
                onChange={(e) =>
                  onUpdate({
                    loans: project.loans.map((row, i) => (i === index ? { ...row, name: e.target.value } : row)),
                  })
                }
              />
            </label>
            <label className="field">
              <span>Lender</span>
              <input
                value={loan.lender}
                onChange={(e) =>
                  onUpdate({
                    loans: project.loans.map((row, i) => (i === index ? { ...row, lender: e.target.value } : row)),
                  })
                }
              />
            </label>
            <Num
              label="Opening principal"
              value={loan.openingPrincipal}
              onChange={(value) =>
                onUpdate({
                  loans: project.loans.map((row, i) => (i === index ? { ...row, openingPrincipal: value } : row)),
                })
              }
            />
            <Num
              label="Interest %"
              value={loan.annualRatePct}
              onChange={(value) =>
                onUpdate({
                  loans: project.loans.map((row, i) => (i === index ? { ...row, annualRatePct: value } : row)),
                })
              }
            />
            <Num
              label="Repayment months"
              value={loan.remainingMonths}
              onChange={(value) =>
                onUpdate({
                  loans: project.loans.map((row, i) => (i === index ? { ...row, remainingMonths: value } : row)),
                })
              }
            />
            <Num
              label="Moratorium months"
              value={loan.moratoriumMonths}
              onChange={(value) =>
                onUpdate({
                  loans: project.loans.map((row, i) => (i === index ? { ...row, moratoriumMonths: value } : row)),
                })
              }
            />
            <label className="field">
              <span>Method</span>
              <select
                value={loan.method}
                onChange={(e) =>
                  onUpdate({
                    loans: project.loans.map((row, i) =>
                      i === index ? { ...row, method: e.target.value as TermLoan["method"] } : row,
                    ),
                  })
                }
              >
                <option value="reducing">Reducing balance</option>
                <option value="emi">EMI</option>
              </select>
            </label>
            <label className="field">
              <span>First repayment month</span>
              <input
                type="date"
                value={loan.startDate}
                onChange={(e) =>
                  onUpdate({
                    loans: project.loans.map((row, i) => (i === index ? { ...row, startDate: e.target.value } : row)),
                  })
                }
              />
            </label>
          </div>
          <button className="ghost" onClick={() => onUpdate({ loans: project.loans.filter((_, i) => i !== index) })}>
            Remove loan
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          onUpdate({
            loans: [
              ...project.loans,
              {
                id: crypto.randomUUID(),
                name: "Term loan",
                lender: project.bank,
                openingPrincipal: 0,
                annualRatePct: 11,
                remainingMonths: 60,
                moratoriumMonths: 0,
                method: "reducing",
                startDate: project.firstYearEnd,
              },
            ],
          })
        }
      >
        Add term loan
      </button>

      <h2>Fixed assets</h2>
      <p className="muted">
        Opening WDV should add up to the last actual net block of {money(lastNet)}. Current opening WDV is {money(opening)}.
        Leave this empty to depreciate the last actual net block at the fallback rate. Additions use year 0 for the estimated year.
      </p>
      {project.assets.length === 0 ? <p className="empty">No asset block yet. The projection will use the fallback depreciation rate.</p> : null}
      {project.assets.map((asset, index) => (
        <div className="card" key={asset.id}>
          <div className="grid">
            <label className="field">
              <span>Asset</span>
              <input
                value={asset.name}
                onChange={(e) =>
                  onUpdate({
                    assets: project.assets.map((row, i) => (i === index ? { ...row, name: e.target.value } : row)),
                  })
                }
              />
            </label>
            <label className="field">
              <span>Method</span>
              <select
                value={asset.method}
                onChange={(e) =>
                  onUpdate({
                    assets: project.assets.map((row, i) =>
                      i === index ? { ...row, method: e.target.value as AssetBlock["method"] } : row,
                    ),
                  })
                }
              >
                <option value="wdv">WDV</option>
                <option value="slm">SLM</option>
              </select>
            </label>
            <Num
              label="Rate %"
              value={asset.ratePct}
              onChange={(value) =>
                onUpdate({
                  assets: project.assets.map((row, i) => (i === index ? { ...row, ratePct: value } : row)),
                })
              }
            />
            <Num
              label="Opening WDV"
              value={asset.openingWdv}
              onChange={(value) =>
                onUpdate({
                  assets: project.assets.map((row, i) => (i === index ? { ...row, openingWdv: value } : row)),
                })
              }
            />
            <Num
              label="Opening gross block"
              value={asset.openingGross}
              onChange={(value) =>
                onUpdate({
                  assets: project.assets.map((row, i) => (i === index ? { ...row, openingGross: value } : row)),
                })
              }
            />
            <Num
              label="Addition amount"
              value={asset.additions[0]?.amount ?? 0}
              onChange={(value) =>
                onUpdate({
                  assets: project.assets.map((row, i) =>
                    i === index
                      ? {
                          ...row,
                          additions: value
                            ? [
                                {
                                  yearOffset: row.additions[0]?.yearOffset ?? 0,
                                  amount: value,
                                  usedUnder180Days: row.additions[0]?.usedUnder180Days ?? false,
                                },
                              ]
                            : [],
                        }
                      : row,
                  ),
                })
              }
            />
            <Num
              label="Addition in future year (0 = estimated)"
              value={asset.additions[0]?.yearOffset ?? 0}
              onChange={(value) =>
                onUpdate({
                  assets: project.assets.map((row, i) =>
                    i === index
                      ? {
                          ...row,
                          additions: [
                            {
                              yearOffset: Math.max(0, Math.round(value)),
                              amount: row.additions[0]?.amount ?? 0,
                              usedUnder180Days: row.additions[0]?.usedUnder180Days ?? false,
                            },
                          ],
                        }
                      : row,
                  ),
                })
              }
            />
            <label className="field check-field">
              <span>Used for less than 180 days</span>
              <input
                type="checkbox"
                checked={asset.additions[0]?.usedUnder180Days ?? false}
                onChange={(e) =>
                  onUpdate({
                    assets: project.assets.map((row, i) =>
                      i === index
                        ? {
                            ...row,
                            additions: [
                              {
                                yearOffset: row.additions[0]?.yearOffset ?? 0,
                                amount: row.additions[0]?.amount ?? 0,
                                usedUnder180Days: e.target.checked,
                              },
                            ],
                          }
                        : row,
                    ),
                  })
                }
              />
            </label>
          </div>
          <button className="ghost" onClick={() => onUpdate({ assets: project.assets.filter((_, i) => i !== index) })}>
            Remove asset
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          onUpdate({
            assets: [
              ...project.assets,
              {
                id: crypto.randomUUID(),
                name: "Plant and machinery",
                method: "wdv",
                ratePct: 15,
                openingWdv: 0,
                openingGross: 0,
                additions: [],
              },
            ],
          })
        }
      >
        Add asset
      </button>
      <h2>Drawing power</h2>
      <div className="grid narrow">
        <Num
          label="Stock margin %"
          value={project.drawingPower.stockMarginPct}
          onChange={(value) => onUpdate({ drawingPower: { ...project.drawingPower, stockMarginPct: value } })}
        />
        <Num
          label="Debtor margin %"
          value={project.drawingPower.debtorMarginPct}
          onChange={(value) => onUpdate({ drawingPower: { ...project.drawingPower, debtorMarginPct: value } })}
        />
        <Num
          label="Fallback depreciation rate %"
          value={project.assumptions.fallbackDepRatePct}
          onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, fallbackDepRatePct: value } })}
        />
      </div>
    </section>
  );
}

export function AssumptionsStep({
  project,
  onUpdate,
}: {
  project: Project;
  onUpdate: (patch: Partial<Project>) => void;
}) {
  const last = project.actuals[project.actualYears - 1];
  return (
    <section className="panel">
      <p className="lead">
        These rates build the estimated and projected years from the last audited year. Fill them from that year, then
        change only what the proposal needs.
      </p>
      <IssueList issues={project.assumptions.proposedCcLimit > 0 ? [] : ["Set the proposed cash credit limit before export."]} />
      <div className="hero-actions">
        <button onClick={() => onUpdate({ assumptions: assumptionsFromLastActual(project) })}>
          Fill from last actual year
        </button>
      </div>
      {last ? (
        <p className="muted">
          Last actual sales {money(last.operating.netSales)}, cash credit {money(last.balance.bankBorrowings)}, inventory{" "}
          {money(last.balance.inventory)}.
        </p>
      ) : null}
      <h2>Growth and costs</h2>
      <div className="grid">
        <Num label="Sales growth %" value={project.assumptions.salesGrowthPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, salesGrowthPct: value } })} />
        <Num label="Material / purchases % of sales" value={project.assumptions.materialPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, materialPct: value } })} />
        <Num label="Power % of sales" value={project.assumptions.powerPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, powerPct: value } })} />
        <Num label="Labour % of sales" value={project.assumptions.labourPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, labourPct: value } })} />
        <Num label="Other direct % of sales" value={project.assumptions.otherDirectPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, otherDirectPct: value } })} />
        <Num label="Selling and admin % of sales" value={project.assumptions.sgaPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, sgaPct: value } })} />
        <Num label="Other income % of sales" value={project.assumptions.otherIncomePct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, otherIncomePct: value } })} />
      </div>
      <h2>Holding period</h2>
      <div className="grid">
        <Num label="Debtor days" value={project.assumptions.debtorDays} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, debtorDays: value } })} />
        <Num label="Inventory days" value={project.assumptions.inventoryDays} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, inventoryDays: value } })} />
        <Num label="Creditor days" value={project.assumptions.creditorDays} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, creditorDays: value } })} />
        <Num label="Minimum cash, days of sales" value={project.assumptions.cashDays} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, cashDays: value } })} />
        <Num label="Other current assets % of sales" value={project.assumptions.otherCaPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, otherCaPct: value } })} />
        <Num label="Other current liabilities % of sales" value={project.assumptions.otherClPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, otherClPct: value } })} />
      </div>
      <h2>Tax, drawings and funding</h2>
      <div className="grid">
        <Num label="Tax rate %" value={project.assumptions.taxRatePct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, taxRatePct: value } })} />
        <Num label="Drawings % of profit" value={project.assumptions.drawingsPctOfPat} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, drawingsPctOfPat: value } })} />
        <Num label="Cash credit rate %" value={project.assumptions.ccRatePct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, ccRatePct: value } })} />
        <Num label="Proposed cash credit limit" value={project.assumptions.proposedCcLimit} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, proposedCcLimit: value } })} />
        <Num label="Unsecured loan interest %" value={project.assumptions.unsecuredInterestPct} onChange={(value) => onUpdate({ assumptions: { ...project.assumptions, unsecuredInterestPct: value } })} />
      </div>
      <p className="muted">
        Projected cash is held at the minimum days of sales. Surplus cash repays cash credit, and a shortfall raises cash
        credit, including above the proposed limit when that limit cannot fund the year. Method II MPBF is the working-capital
        gap less 25% of current assets.
      </p>
    </section>
  );
}

export function ReviewStep({
  project,
  report,
  tab,
  onTab,
  onFix,
}: {
  project: Project;
  report: ReturnType<typeof calculateReport>;
  tab: ReportTab;
  onTab: (tab: ReportTab) => void;
  onFix: (step: StepId) => void;
}) {
  const missing = stepIssues(project, "review");
  const openChecks = reviewCount(report);
  const estimated = report.years.find((item) => item.kind === "Estimated");
  const years = report.years.map((item) => `${item.label} · ${item.kind}`);

  return (
    <section className="report">
      <div className="print-cover">
        <p className="eyebrow">{project.firmName || "CMA data"}</p>
        <h1>{project.companyName || "Untitled borrower"}</h1>
        <p>
          {project.address} · {titleCase(project.constitution)} · {titleCase(project.businessType)}
        </p>
        <p>
          {project.bank} · {project.loanPurpose} · {unitLabel(project.unit)}
        </p>
      </div>
      {missing.length ? (
        <div className="balance-banner bad no-print">
          This pack is not ready for the bank file.
          <IssueList issues={missing} />
          <div className="hero-actions">
            {!stepIssues(project, "particulars").length ? null : (
              <button onClick={() => onFix("particulars")}>Fix particulars</button>
            )}
            {!stepIssues(project, "actuals").length ? null : <button onClick={() => onFix("actuals")}>Fix actuals</button>}
            {!stepIssues(project, "facilities").length ? null : (
              <button onClick={() => onFix("facilities")}>Fix facilities</button>
            )}
            {!stepIssues(project, "assumptions").length ? null : (
              <button onClick={() => onFix("assumptions")}>Fix assumptions</button>
            )}
          </div>
        </div>
      ) : (
        <div className={`balance-banner ${openChecks ? "bad" : "ok"} no-print`}>
          {openChecks
            ? `${openChecks} check${openChecks === 1 ? "" : "s"} still need review before export.`
            : "The preparation steps are complete and every check is clear."}
        </div>
      )}
      <div className="tabs no-print">
        {REPORT_TABS.map((item) => (
          <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => onTab(item.id)}>
            {item.label}
            {item.id === "checks" && openChecks ? ` · ${openChecks}` : ""}
          </button>
        ))}
      </div>

      <div className={tab === "overview" ? "" : "print-only"}>
        <div className="kpis">
          <article>
            <span>Latest estimated sales</span>
            <strong>{money(estimated?.operating.netSales)}</strong>
          </article>
          <article>
            <span>Method II MPBF</span>
            <strong>{money(estimated?.mpbf.methodII)}</strong>
          </article>
          <article>
            <span>Average DSCR</span>
            <strong>{ratioText(report.averageDscr)}</strong>
          </article>
          <article>
            <span>Checks to review</span>
            <strong>{openChecks}</strong>
          </article>
        </div>
        <p className="muted no-print">Read Form I, clear the checks, then move through Forms II to VI, ratios, DSCR and the repayment schedule.</p>
      </div>

      <div className={tab === "form1" ? "sheet" : "sheet print-only"}>
        <h2>Form I — Borrower and limits</h2>
        <dl className="form-one">
          <div><dt>Name of business</dt><dd>{project.companyName || "Untitled borrower"}</dd></div>
          <div><dt>Constitution</dt><dd>{titleCase(project.constitution)}</dd></div>
          <div><dt>Line of activity</dt><dd>{titleCase(project.businessType)}</dd></div>
          <div><dt>Bank and branch</dt><dd>{project.bank || "—"}</dd></div>
          <div><dt>Purpose</dt><dd>{project.loanPurpose || "—"}</dd></div>
          <div><dt>Amounts in</dt><dd>{unitLabel(project.unit)}</dd></div>
          <div><dt>Proposed cash credit</dt><dd>{money(project.assumptions.proposedCcLimit)}</dd></div>
        </dl>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Year</th>
                <th>Kind</th>
                <th>Net sales</th>
                <th>PAT</th>
                <th>Current ratio</th>
                <th>Method II MPBF</th>
                <th>DSCR</th>
              </tr>
            </thead>
            <tbody>
              {report.years.map((year) => (
                <tr key={year.yearEnd}>
                  <td>{year.label}</td>
                  <td>{year.kind}</td>
                  <td>{money(year.operating.netSales)}</td>
                  <td>{money(year.operating.profitAfterTax)}</td>
                  <td>{ratioText(year.ratios.currentRatio)}</td>
                  <td>{money(year.mpbf.methodII)}</td>
                  <td>{ratioText(year.dscr.dscr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Statement show={tab === "form2"} title="Form II — Operating statement" years={years} rows={[
        ["Net sales", report.years.map((item) => item.operating.netSales)],
        ["Opening stock", report.years.map((item) => item.operating.openingStock)],
        ["Raw material / purchases", report.years.map((item) => item.operating.rawMaterial)],
        ["Power and fuel", report.years.map((item) => item.operating.powerFuel)],
        ["Direct labour", report.years.map((item) => item.operating.directLabour)],
        ["Other direct expenses", report.years.map((item) => item.operating.otherDirect)],
        ["Depreciation", report.years.map((item) => item.operating.depreciation)],
        ["Closing stock", report.years.map((item) => item.operating.closingStock)],
        ["Cost of sales", report.years.map((item) => item.operating.costOfSales)],
        ["Gross profit", report.years.map((item) => item.operating.grossProfit)],
        ["Selling and administrative expenses", report.years.map((item) => item.operating.sellingAdmin)],
        ["Operating profit", report.years.map((item) => item.operating.operatingProfit)],
        ["Interest", report.years.map((item) => item.operating.interest)],
        ["Other income", report.years.map((item) => item.operating.otherIncome)],
        ["Profit before tax", report.years.map((item) => item.operating.profitBeforeTax)],
        ["Tax", report.years.map((item) => item.operating.tax)],
        ["Profit after tax", report.years.map((item) => item.operating.profitAfterTax)],
        ["Drawings / dividend", report.years.map((item) => item.operating.drawings)],
        ["Retained profit", report.years.map((item) => item.operating.retainedProfit)],
      ]} />
      <Statement show={tab === "form3"} title="Form III — Balance sheet" years={years} rows={[
        ["Cash and bank", report.years.map((item) => item.balance.cash)],
        ["Debtors", report.years.map((item) => item.balance.debtors)],
        ["Inventory", report.years.map((item) => item.balance.inventory)],
        ["Other current assets", report.years.map((item) => item.balance.otherCurrentAssets)],
        ["Total current assets", report.years.map((item) => item.balance.currentAssets)],
        ["Gross block", report.years.map((item) => item.balance.grossBlock)],
        ["Accumulated depreciation", report.years.map((item) => item.balance.accumulatedDepreciation)],
        ["Net block", report.years.map((item) => item.balance.netBlock)],
        ["Other non-current assets", report.years.map((item) => item.balance.otherNonCurrentAssets)],
        ["Intangible assets", report.years.map((item) => item.balance.intangibleAssets)],
        ["Total assets", report.years.map((item) => item.balance.totalAssets)],
        ["Bank borrowings", report.years.map((item) => item.balance.bankBorrowings)],
        ["Creditors", report.years.map((item) => item.balance.creditors)],
        ["Other current liabilities", report.years.map((item) => item.balance.otherCurrentLiabilities)],
        ["Term loan due within a year", report.years.map((item) => item.balance.currentMaturityTermLoan)],
        ["Total current liabilities", report.years.map((item) => item.balance.currentLiabilities)],
        ["Term loans", report.years.map((item) => item.balance.termLoans)],
        ["Unsecured loans", report.years.map((item) => item.balance.unsecuredLoans)],
        ["Other term liabilities", report.years.map((item) => item.balance.otherTermLiabilities)],
        ["Capital", report.years.map((item) => item.balance.capital)],
        ["Reserves", report.years.map((item) => item.balance.reserves)],
        ["Total liabilities", report.years.map((item) => item.balance.totalLiabilities)],
        ["Difference", report.years.map((item) => item.balance.difference)],
      ]} />
      <Statement show={tab === "form4"} title="Form IV — Current assets and liabilities" years={years} rows={[
        ["Inventory", report.years.map((item) => item.balance.inventory)],
        ["Inventory holding days", report.years.map((item) => item.ratios.inventoryDays)],
        ["Debtors", report.years.map((item) => item.balance.debtors)],
        ["Debtor days", report.years.map((item) => item.ratios.debtorDays)],
        ["Creditors", report.years.map((item) => item.balance.creditors)],
        ["Creditor days", report.years.map((item) => item.ratios.creditorDays)],
        ["Cash and bank", report.years.map((item) => item.balance.cash)],
        ["Other current assets", report.years.map((item) => item.balance.otherCurrentAssets)],
        ["Total current assets", report.years.map((item) => item.balance.currentAssets)],
        ["Other current liabilities, excluding bank borrowing", report.years.map((item) => item.mpbf.otherCurrentLiabilities)],
      ]} />
      <Statement show={tab === "form5"} title="Form V — Maximum permissible bank finance" years={years} rows={[
        ["Total current assets", report.years.map((item) => item.mpbf.currentAssets)],
        ["Other current liabilities", report.years.map((item) => item.mpbf.otherCurrentLiabilities)],
        ["Working capital gap", report.years.map((item) => item.mpbf.workingCapitalGap)],
        ["Net working capital", report.years.map((item) => item.mpbf.netWorkingCapital)],
        ["Method I margin, 25% of gap", report.years.map((item) => item.mpbf.methodIMargin)],
        ["MPBF Method I", report.years.map((item) => item.mpbf.methodI)],
        ["Method II margin, 25% of current assets", report.years.map((item) => item.mpbf.methodIIMargin)],
        ["MPBF Method II", report.years.map((item) => item.mpbf.methodII)],
        ["Gap less net working capital", report.years.map((item) => item.mpbf.gapLessNwc)],
        ["Nayak need, 25% of net sales", report.years.map((item) => item.mpbf.nayakNeed)],
        ["Nayak margin, 5% of net sales", report.years.map((item) => item.mpbf.nayakMargin)],
        ["MPBF Nayak, 20% of sales", report.years.map((item) => item.mpbf.nayak)],
        ["Drawing power", report.years.map((item) => item.drawingPower)],
        ["Bank borrowings", report.years.map((item) => item.balance.bankBorrowings)],
      ]} />
      <Statement show={tab === "form6"} title="Form VI — Fund flow" years={years} rows={[
        ["Sources", report.years.map((item) => item.fundFlow?.sources ?? null)],
        ["Uses", report.years.map((item) => item.fundFlow?.uses ?? null)],
        ["Long-term surplus / (deficit)", report.years.map((item) => item.fundFlow?.longTermSurplus ?? null)],
        ["Increase / (decrease) in current assets", report.years.map((item) => item.fundFlow?.increaseInCurrentAssets ?? null)],
        ["Increase / (decrease) in current liabilities other than bank borrowing", report.years.map((item) => item.fundFlow?.increaseInCurrentLiabilities ?? null)],
        ["Increase / (decrease) in working capital gap", report.years.map((item) => item.fundFlow?.increaseInWorkingCapitalGap ?? null)],
        ["Increase / (decrease) in bank borrowings", report.years.map((item) => item.fundFlow?.increaseInBankBorrowings ?? null)],
      ]} />
      <Statement show={tab === "ratios"} title="Ratios" years={years} rows={[
        ["Current ratio", report.years.map((item) => item.ratios.currentRatio)],
        ["TOL / TNW", report.years.map((item) => item.ratios.tolTnw)],
        ["Net profit margin %", report.years.map((item) => item.ratios.netProfitMargin)],
        ["Interest cover", report.years.map((item) => item.ratios.interestCover)],
        ["Debtor days", report.years.map((item) => item.ratios.debtorDays)],
        ["Inventory days", report.years.map((item) => item.ratios.inventoryDays)],
        ["Creditor days", report.years.map((item) => item.ratios.creditorDays)],
      ]} />
      <Statement show={tab === "dscr"} title="Debt service coverage" years={years} rows={[
        ["PAT", report.years.map((item) => item.dscr.pat)],
        ["Depreciation", report.years.map((item) => item.dscr.depreciation)],
        ["Term interest", report.years.map((item) => item.dscr.termInterest)],
        ["Principal", report.years.map((item) => item.dscr.principal)],
        ["Debt service", report.years.map((item) => item.dscr.denominator)],
        ["DSCR", report.years.map((item) => item.dscr.dscr)],
      ]} />

      <div className={tab === "schedule" ? "sheet" : "sheet print-only"}>
        <h2>Repayment schedule</h2>
        {report.schedule.length === 0 ? <p className="empty">No term-loan schedule on this client.</p> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Loan</th>
                  <th>Month</th>
                  <th>Opening</th>
                  <th>Interest</th>
                  <th>Principal</th>
                  <th>Closing</th>
                </tr>
              </thead>
              <tbody>
                {report.schedule.map((row, index) => (
                  <tr key={`${row.loanId}-${row.month}-${index}`}>
                    <td>{row.loanName}</td>
                    <td>{row.month}</td>
                    <td>{money(row.opening)}</td>
                    <td>{money(row.interest)}</td>
                    <td>{money(row.principal)}</td>
                    <td>{money(row.closing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={tab === "checks" ? "sheet" : "sheet print-only"}>
        <h2>Checks before the bank file</h2>
        <div className="table-wrap">
          <table className="checks-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Check</th>
                <th>Result</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {report.years.flatMap((item) =>
                item.checks.map((check) => (
                  <tr key={`${item.yearEnd}-${check.id}`} className={check.ok ? "" : "bad-row"}>
                    <td>{item.label}</td>
                    <td>{check.label}</td>
                    <td>{check.ok ? "OK" : "Review"}</td>
                    <td>{check.detail}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function titleCase(value: string): string {
  return value ? value[0].toUpperCase() + value.slice(1) : value;
}

function IssueList({ issues }: { issues: string[] }) {
  if (!issues.length) return null;
  return (
    <ul className="issues">
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  );
}

function Statement({
  show,
  title,
  years,
  rows,
}: {
  show: boolean;
  title: string;
  years: string[];
  rows: [string, Array<number | null>][];
}) {
  return (
    <div className={show ? "sheet" : "sheet print-only"}>
      <h2>{title}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Particulars</th>
              {years.map((year) => (
                <th key={year}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, values]) => (
              <tr key={label}>
                <td>{label}</td>
                {values.map((value, index) => (
                  <td key={index}>{money(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
