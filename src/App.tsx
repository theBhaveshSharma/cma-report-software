import { useEffect, useMemo, useState } from "react";
import { calculateReport, emptyBalance, emptyOperating } from "./engine/calculate";
import { createBlankProject, createSampleProject } from "./engine/sample";
import type { Project } from "./engine/types";
import { downloadWorkbook } from "./export/excel";
import {
  cloneProject,
  firstIncompleteActual,
  nextStep,
  previousStep,
  resumeStep,
  STEPS,
  stepIssues,
  stepReady,
  type ReportTab,
  type StepId,
} from "./flow";
import { unitLabel } from "./format";
import {
  ActualsStep,
  AssumptionsStep,
  Desk,
  FacilitiesStep,
  FlowTrack,
  ParticularsStep,
  ReviewStep,
} from "./steps";

function resizeActuals(project: Project): Project {
  const actuals = [...project.actuals];
  while (actuals.length < project.actualYears) {
    actuals.push({ operating: emptyOperating(), balance: emptyBalance() });
  }
  return { ...project, actuals: actuals.slice(0, project.actualYears) };
}
import { loadProjects, loadSession, saveProjects, saveSession } from "./storage";
import "./index.css";

const SAMPLE_NAME = "Meera Engineering Works";

export default function App() {
  const session = loadSession();
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [activeId, setActiveId] = useState<string | null>(() =>
    session.activeId && loadProjects().some((item) => item.id === session.activeId) ? session.activeId : null,
  );
  const [step, setStep] = useState<StepId>(session.step);
  const [actualIndex, setActualIndex] = useState(session.actualIndex);
  const [tab, setTab] = useState<ReportTab>(session.tab);
  const [notice, setNotice] = useState("");

  const project = projects.find((item) => item.id === activeId) ?? null;
  const report = useMemo(() => (project ? calculateReport(project) : null), [project]);

  useEffect(() => {
    saveSession({ activeId, step, actualIndex, tab });
  }, [activeId, step, actualIndex, tab]);

  function persist(next: Project[]) {
    setProjects(next);
    saveProjects(next);
  }

  function update(patch: Partial<Project> | ((current: Project) => Project)) {
    if (!project) return;
    const updated = typeof patch === "function" ? patch(project) : { ...project, ...patch };
    const stamped = { ...resizeActuals(updated), updatedAt: new Date().toISOString() };
    persist(projects.map((item) => (item.id === stamped.id ? stamped : item)));
  }

  function openExisting(next: Project, preferred?: StepId) {
    const exists = projects.some((item) => item.id === next.id);
    persist(exists ? projects.map((item) => (item.id === next.id ? next : item)) : [next, ...projects]);
    setActiveId(next.id);
    const landing = preferred ?? resumeStep(next);
    setStep(landing);
    setActualIndex(landing === "actuals" ? firstIncompleteActual(next) : 0);
    setTab("overview");
    setNotice("");
  }

  function goDesk() {
    setActiveId(null);
    setNotice("");
  }

  function continueFlow() {
    if (!project) return;
    if (step === "particulars" && !stepReady(project, "particulars")) {
      setNotice(stepIssues(project, "particulars")[0] ?? "Complete the particulars.");
      return;
    }
    if (step === "actuals") {
      const unfinished = firstIncompleteActual(project);
      if (!stepReady(project, "actuals")) {
        setActualIndex(unfinished);
        setNotice(stepIssues(project, "actuals")[0] ?? "Finish the actual years.");
        return;
      }
      if (actualIndex < project.actualYears - 1) {
        setActualIndex(actualIndex + 1);
        setNotice("");
        return;
      }
    }
    if (step === "facilities" && !stepReady(project, "facilities")) {
      setNotice(stepIssues(project, "facilities")[0] ?? "Match the asset schedule to the last actual net block.");
      return;
    }
    const following = nextStep(step);
    if (following) {
      setStep(following);
      setNotice("");
    }
  }

  function backFlow() {
    if (step === "actuals" && actualIndex > 0) {
      setActualIndex(actualIndex - 1);
      setNotice("");
      return;
    }
    const prior = previousStep(step);
    if (!prior) {
      goDesk();
      return;
    }
    setStep(prior);
    if (prior === "actuals" && project) setActualIndex(project.actualYears - 1);
    setNotice("");
  }

  if (!project || !report) {
    return (
      <Desk
        projects={projects}
        onNew={() => openExisting(createBlankProject(), "particulars")}
        onSample={() => {
          const existing = projects.find((item) => item.companyName === SAMPLE_NAME);
          openExisting(existing ?? createSampleProject(), existing ? resumeStep(existing) : "review");
        }}
        onOpen={(item) => openExisting(item)}
        onDuplicate={(item) => openExisting(cloneProject(item), "particulars")}
        onDelete={(item) => {
          const name = item.companyName || "this untitled borrower";
          if (!window.confirm(`Delete ${name}? This removes the CMA from this browser.`)) return;
          persist(projects.filter((row) => row.id !== item.id));
          if (activeId === item.id) goDesk();
        }}
      />
    );
  }

  const stepNumber = STEPS.findIndex((item) => item.id === step) + 1;
  const continueLabel =
    step === "particulars"
      ? "Continue to actual accounts"
      : step === "actuals" && actualIndex < project.actualYears - 1
        ? "Next actual year"
        : step === "actuals"
          ? "Continue to facilities"
          : step === "facilities"
            ? "Continue to assumptions"
            : step === "assumptions"
              ? "Calculate and review"
              : "";

  function stepReadyInFlow(id: StepId) {
    const index = STEPS.findIndex((item) => item.id === id);
    const priorReady = STEPS.slice(0, index).every((prior) => stepReady(project!, prior.id));
    if (id === "review") return priorReady && stepReady(project!, "review") && reviewReady(report!);
    return priorReady && stepReady(project!, id);
  }

  return (
    <div className="app">
      <header className="app-bar no-print">
        <button className="brand" onClick={goDesk}>
          CMA Desk
        </button>
        <div className="app-bar-client">
          <strong>{project.companyName || "Untitled borrower"}</strong>
          <span>
            {project.bank || "Bank not set"} · {unitLabel(project.unit)}
          </span>
        </div>
      </header>
      <div className="flow-shell no-print">
        <FlowTrack
          current={step}
          isReady={stepReadyInFlow}
          onSelect={(next) => {
            setStep(next);
            if (next === "actuals") setActualIndex(firstIncompleteActual(project));
            setNotice("");
          }}
        />
      </div>

      <main>
        <header className="top no-print">
          <div>
            <p className="eyebrow">
              {project.firmName || "Working papers"} · Step {stepNumber} of {STEPS.length}
            </p>
            <h1>{STEPS.find((item) => item.id === step)?.label}</h1>
          </div>
          {step === "review" ? (
            <div className="top-actions">
              <button
                onClick={async () => {
                  await downloadWorkbook(project, report);
                  setNotice("Excel workbook downloaded.");
                }}
              >
                Download Excel
              </button>
              <button className="primary" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          ) : null}
        </header>
        {notice ? <p className="notice no-print">{notice}</p> : null}

        {step === "particulars" ? <ParticularsStep project={project} onUpdate={update} /> : null}
        {step === "actuals" ? (
          <ActualsStep project={project} actualIndex={actualIndex} onIndex={setActualIndex} onUpdate={update} />
        ) : null}
        {step === "facilities" ? <FacilitiesStep project={project} onUpdate={update} /> : null}
        {step === "assumptions" ? <AssumptionsStep project={project} onUpdate={update} /> : null}
        {step === "review" ? (
          <ReviewStep project={project} report={report} tab={tab} onTab={setTab} onFix={setStep} />
        ) : null}

        <footer className="step-footer no-print">
          <button onClick={backFlow}>{step === "particulars" ? "Back to desk" : "Back"}</button>
          <p className="muted">Changes save as you type.</p>
          {step === "review" ? (
            <button className="primary" onClick={() => setTab("checks")}>
              Open checks
            </button>
          ) : (
            <button className="primary" onClick={continueFlow}>
              {continueLabel}
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}

function reviewReady(report: NonNullable<ReturnType<typeof calculateReport>>) {
  return report.years.every((year) => year.checks.every((check) => check.ok));
}
