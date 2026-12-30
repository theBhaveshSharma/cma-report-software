import { describe, expect, it } from "vitest";
import { assumptionsFromLastActual, actualsIssues, deskStatus, resumeStep, stepReady } from "./flow";
import { calculateReport } from "./engine/calculate";
import { createBlankProject, createSampleProject } from "./engine/sample";

describe("CMA preparation flow", () => {
  it("starts a blank client on particulars", () => {
    const project = createBlankProject();
    expect(resumeStep(project)).toBe("particulars");
    expect(stepReady(project, "particulars")).toBe(false);
    expect(actualsIssues(project).length).toBeGreaterThan(0);
  });

  it("sends the sample straight to review and marks it ready", () => {
    const project = createSampleProject();
    const report = calculateReport(project);
    expect(resumeStep(project)).toBe("review");
    expect(deskStatus(project, report)).toBe("Ready to export");
  });

  it("fills projection assumptions from the last actual year", () => {
    const project = createSampleProject();
    const filled = assumptionsFromLastActual(project);
    expect(filled.materialPct).toBeGreaterThan(50);
    expect(filled.debtorDays).toBeGreaterThan(80);
    expect(filled.proposedCcLimit).toBe(127);
  });
});
