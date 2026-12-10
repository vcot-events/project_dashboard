import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ClipboardCheck,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { Project, ProjectStatus } from "./types";
import { demoProject, uid } from "./data";
import { projectQuality } from "./quality";
import IntakeForm from "./components/IntakeForm";
import DocumentsReview from "./components/DocumentsReview";
import AsanaHandoff from "./components/AsanaHandoff";
import NewProjectForm from "./components/NewProjectForm";

type Tab = "intake" | "documents" | "asana";

const STORAGE_KEY = "vcot-project-dashboard-v1";

function statusClass(status: ProjectStatus): string {
  switch (status) {
    case "Intake": return "intake";
    case "Drafting": return "drafting";
    case "QC Review": return "qc";
    case "Asana Ready": return "ready";
    case "Active": return "active";
  }
}

function projectInitials(project: Project): string {
  const source = project.name || project.unit || "Project";
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "P";
}

function loadProjects(): Project[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [demoProject()];
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) && parsed.length ? parsed : [demoProject()];
  } catch {
    return [demoProject()];
  }
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("intake");
  const [showIntake, setShowIntake] = useState(false);
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  const [findingNavigation, setFindingNavigation] = useState<{ section: string; field?: string; request: number } | null>(null);
  const tabOrder: Tab[] = ["intake", "documents", "asana"];
  const prevTab = useRef<Tab>(tab);
  const tabDirection = tabOrder.indexOf(tab) >= tabOrder.indexOf(prevTab.current) ? "right" : "left";
  prevTab.current = tab;

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  const selected = useMemo(
    () => projects.find((project) => project.id === selectedId) || null,
    [projects, selectedId],
  );
  const quality = useMemo(() => (selected ? projectQuality(selected) : null), [selected]);

  function updateProject(next: Project) {
    const result = projectQuality(next);
    const status = next.status === "Active" ? "Active" : result.status;
    setProjects((current) =>
      current.map((project) =>
        project.id === next.id ? { ...next, status, updatedAt: new Date().toISOString() } : project,
      ),
    );
  }

  function fillMissingInfo(project: Project) {
    setSelectedId(project.id);
    setTab("intake");
    setMissingNotice(project.id);
  }

  function navigateToFinding(section: string, field?: string) {
    setTab("intake");
    setFindingNavigation((current) => ({ section, field, request: (current?.request ?? 0) + 1 }));
  }

  function addDemo() {
    const project = demoProject();
    project.id = uid("project");
    setProjects((current) => [project, ...current]);
    setSelectedId(project.id);
    setTab("intake");
  }

  function generateDrafts(project: Project) {
    const raci = project.raci.length
      ? project.raci
      : project.milestones.map((milestone) => ({
          id: uid("raci"),
          activity: milestone.name,
          assignments: {},
        }));
    const result = projectQuality({ ...project, raci });
    setProjects((current) =>
      current.map((item) =>
        item.id === project.id
          ? { ...project, raci, status: result.status, documentsGenerated: true, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
    setTab("documents");
  }

  function sendToAsana(project: Project) {
    setProjects((current) =>
      current.map((item) =>
        item.id === project.id
          ? { ...item, status: "Active", updatedAt: new Date().toISOString() }
          : item,
      ),
    );
  }

  function deleteProject(id: string) {
    const target = projects.find((project) => project.id === id);
    if (!target || !window.confirm(`Remove ${target.name || "Untitled Project"}?`)) return;
    setProjects((current) => current.filter((project) => project.id !== id));
    setSelectedId(null);
  }

  return (
    <div className="app">
      <div className="brand-banner">
        <img src="/transformational-light-burst-banner.png" alt="Transforms — Division of Organizational Transformation" />
      </div>
      <main className="page">
        <div key={selected ? `detail-${selected.id}` : "portfolio"} className={`view-glide ${selected ? "glide-right" : "glide-left"}`}>
        {!selected ? (
          <div>
            <div className="page-head">
              <div>
                <h2>Project portfolio</h2>
                <p>Intake, drafting, and handoff state</p>
              </div>
              <div className="page-head-actions">
                <button className="button" onClick={addDemo}><Sparkles size={15} /> Example intake</button>
                <button className="button primary" onClick={() => setShowIntake(true)}><UserPlus size={15} /> Add Project</button>
              </div>
            </div>
            {projects.length === 0 ? (
              <div className="empty">
                <h2>No projects yet</h2>
                <p>Create an intake to start the PM document suite.</p>
              </div>
            ) : (
              <div className="project-grid">
                {projects.map((project) => {
                  const cardQuality = projectQuality(project);
                  return (
                    <article
                      className={`project-card ${!project.documentsGenerated || cardQuality.score < 100 ? "unfinished" : ""}`}
                      key={project.id}
                    >
                      <div className={`project-card-band ${statusClass(project.status)}`}>
                        <div className="project-mark">{projectInitials(project)}</div>
                        <span className={`pill ${statusClass(project.status)}`}>{project.status}</span>
                      </div>
                      <div className="project-card-body">
                        <h3>{project.name || "Untitled intake"}</h3>
                        <div className="meta">
                          {project.unit} · {project.projectType === "process" ? "Process improvement" : "General"} · Updated {new Date(project.updatedAt).toLocaleDateString()}
                        </div>
                        <div className="project-card-facts">
                          <div>
                            <span>Sponsor</span>
                            <strong>{project.sponsor || "Unassigned"}</strong>
                          </div>
                          <div>
                            <span>Target close</span>
                            <strong>{project.targetClose || "Not set"}</strong>
                          </div>
                        </div>
                      </div>
                      <footer>
                        <div className="card-actions">
                          <button
                            className="button"
                            onClick={() => {
                              setSelectedId(project.id);
                              setTab("documents");
                              generateDrafts(project);
                            }}
                          >
                            Generate
                          </button>
                          <button className="button" onClick={() => fillMissingInfo(project)}>
                            Fill missing info
                          </button>
                        </div>
                        <button className="button primary" onClick={() => { setSelectedId(project.id); setTab("intake"); }}>
                          Open
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="page-head">
              <div>
                <button className="button" onClick={() => setSelectedId(null)}>
                  <ArrowLeft size={15} /> Portfolio
                </button>
                <h2 style={{ marginTop: 12 }}>{selected.name || "Untitled intake"}</h2>
                <p>{selected.unit} · {selected.projectType === "process" ? "DMAIC project" : "General project"}</p>
              </div>
              <div className="page-head-actions">
                <button className="button" onClick={addDemo}><Sparkles size={15} /> Example intake</button>
                <button className="button primary" onClick={() => setShowIntake(true)}><UserPlus size={15} /> Add Project</button>
                <button className="button danger" onClick={() => deleteProject(selected.id)}>
                  <Trash2 size={15} /> Remove
                </button>
              </div>
            </div>

            <div className="project-layout">
              <aside className="side-panel">
                <section className="panel">
                  <h3>Quality check</h3>
                  <div className="metric">
                    <span>Completeness</span>
                    <strong>{quality?.score ?? 0}%</strong>
                  </div>
                  <div className="meter"><span style={{ width: `${quality?.score ?? 0}%` }} /></div>
                  <div className="metric">
                    <span>Status</span>
                    <span className={`pill ${statusClass(selected.status)}`}>{selected.status}</span>
                  </div>
                </section>

                <section className="panel">
                  <h3>Follow-ups</h3>
                  <ul className="findings">
                    {quality?.findings.map((finding, index) => (
                      <li key={`${finding.section}-${index}`}>
                        <button className="finding finding-button" type="button" onClick={() => navigateToFinding(finding.section, finding.field)}>
                          <span className="finding-title">
                            <strong>{finding.section}</strong>
                            <span className={`pill ${finding.severity}`}>{finding.severity}</span>
                          </span>
                          <span className="finding-message">{finding.message}</span>
                        </button>
                      </li>
                    ))}
                    {quality?.findings.length === 0 && <li className="finding">No blockers or warnings found.</li>}
                  </ul>
                </section>
              </aside>

              <section>
                <nav className="tabs" aria-label="Project workflow">
                  <button className={`tab ${tab === "intake" ? "active" : ""}`} onClick={() => setTab("intake")}>
                    <ClipboardCheck size={15} /> Intake
                  </button>
                  <button className={`tab ${tab === "documents" ? "active" : ""}`} onClick={() => setTab("documents")}>
                    <FileSpreadsheet size={15} /> PM documents
                  </button>
                  <button className={`tab ${tab === "asana" ? "active" : ""}`} onClick={() => setTab("asana")}>
                    <RefreshCw size={15} /> Asana
                  </button>
                </nav>

                <div key={tab} className={`view-glide glide-${tabDirection}`}>
                {tab === "intake" && (
                  <IntakeForm
                    project={selected}
                    onChange={updateProject}
                    onGenerateDrafts={() => generateDrafts(selected)}
                    missingNotice={missingNotice === selected.id}
                    onDismissMissingNotice={() => setMissingNotice(null)}
                    navigationRequest={findingNavigation}
                  />
                )}
                {tab === "documents" && <DocumentsReview project={selected} />}
                {tab === "asana" && quality && (
                  <AsanaHandoff
                    project={selected}
                    canSend={quality.canSendToAsana}
                    findings={quality.findings}
                    onSend={() => sendToAsana(selected)}
                  />
                )}
                </div>
              </section>
            </div>
          </div>
        )}
        </div>
      </main>
      {showIntake && (
        <NewProjectForm
          onClose={() => setShowIntake(false)}
          onAdd={(project) => {
            setProjects((current) => [project, ...current]);
            setSelectedId(project.id);
            setTab("intake");
            setShowIntake(false);
          }}
        />
      )}
    </div>
  );
}
