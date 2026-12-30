import type { Project } from "./engine/types";
import type { ReportTab, StepId } from "./flow";

const KEY = "cma-desk-v1";
const SESSION_KEY = "cma-desk-session-v1";

export interface DeskSession {
  activeId: string | null;
  step: StepId;
  actualIndex: number;
  tab: ReportTab;
}

const DEFAULT_SESSION: DeskSession = {
  activeId: null,
  step: "particulars",
  actualIndex: 0,
  tab: "overview",
};

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]) {
  localStorage.setItem(KEY, JSON.stringify(projects));
}

export function loadSession(): DeskSession {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_SESSION;
    const parsed = JSON.parse(raw) as Partial<DeskSession>;
    return {
      activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
      step: parsed.step ?? "particulars",
      actualIndex: Number.isFinite(parsed.actualIndex) ? Number(parsed.actualIndex) : 0,
      tab: parsed.tab ?? "overview",
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

export function saveSession(session: DeskSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
