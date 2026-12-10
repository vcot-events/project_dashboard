import { useEffect, useMemo, type ReactNode } from "react";
import { ClipboardList, Handshake, ListChecks, CalendarClock, Paperclip, Plus, ShieldCheck, Trash2 } from "lucide-react";
import type { Project, RaidType } from "../types";
import { projectQuality } from "../quality";

interface IntakeFormProps {
  project: Project;
  onChange: (project: Project) => void;
  onGenerateDrafts: () => void;
  missingNotice?: boolean;
  onDismissMissingNotice?: () => void;
  navigationRequest?: { section: string; field?: string; request: number } | null;
}

type FieldType = "text" | "date" | "textarea" | "select";

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  options,
  wide = false,
  placeholder,
  error,
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: FieldType;
  required?: boolean;
  options?: string[];
  wide?: boolean;
  placeholder?: string;
  error?: string;
  min?: string;
}) {
  const missing = required && !value.trim();
  const invalid = missing || Boolean(error);

  return (
    <label className={`field ${wide ? "wide" : ""}`}>
      <span>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      {type === "textarea" ? (
        <textarea
          className={`input ${missing ? "missing" : ""}`}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : type === "select" ? (
        <select className={`input ${missing ? "missing" : ""}`} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select</option>
          {options?.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input
          className={`input ${invalid ? "missing" : ""}`}
          type={type}
          value={value}
          placeholder={placeholder}
          min={min}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {missing && <span className="missing-note">Highlighted for kickoff follow-up</span>}
      {error && <span className="missing-note" role="alert">{error}</span>}
    </label>
  );
}

function ItemCard({
  title,
  children,
  onRemove,
}: {
  title: string;
  children: ReactNode;
  onRemove: () => void;
}) {
  return (
    <div className="item-card">
      <div className="item-head">
        <span className="item-title">{title || "Untitled item"}</span>
        <button className="button icon" onClick={onRemove} aria-label={`Remove ${title || "item"}`}>
          <Trash2 size={15} />
        </button>
      </div>
      {children}
    </div>
  );
}

export default function IntakeForm({ project, onChange, onGenerateDrafts, missingNotice, onDismissMissingNotice, navigationRequest }: IntakeFormProps) {
  const set = <K extends keyof Project>(key: K, value: Project[K]) => onChange({ ...project, [key]: value });
  const dateRangeError = project.startDate && project.targetClose && project.targetClose < project.startDate
    ? "Target close date must be on or after the start date."
    : undefined;
  const quality = useMemo(() => projectQuality(project), [project]);
  const missingFindings = useMemo(
    () => quality.findings.filter((finding) => finding.severity === "blocking"),
    [quality.findings],
  );

  const sectionAnchors: Record<string, string> = {
    "Project basics": "project-basics",
    Schedule: "schedule-and-sponsorship",
    Sponsorship: "schedule-and-sponsorship",
    Team: "team-and-task-ownership",
    Stakeholders: "known-stakeholders",
    RACI: "raci-assignments",
    RAID: "raid-log",
    "Lessons learned": "lessons-learned-and-meeting-notes",
    SIPOC: "sipoc",
    DMAIC: "dmaic-project-charter-summary",
  };

  useEffect(() => {
    if (!missingNotice) return;
    const firstFinding = missingFindings.find((finding) => {
      if (finding.section === "Schedule" && finding.field === "Milestones") {
        return true;
      }
      return Boolean(sectionAnchors[finding.section]);
    });
    if (!firstFinding) return;
    const anchorId = firstFinding.section === "Schedule" && firstFinding.field === "Milestones"
      ? "major-milestones"
      : sectionAnchors[firstFinding.section];
    document.getElementById(anchorId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [missingNotice, missingFindings]);

  useEffect(() => {
    if (!navigationRequest) return;
    const { section, field } = navigationRequest;
    const anchorId = section === "Schedule" && field === "Milestones"
      ? "major-milestones"
      : sectionAnchors[section];
    if (!anchorId) return;
    document.getElementById(anchorId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [navigationRequest]);

  return (
    <div>
      {missingNotice && (
        <section className="notice">
          <strong>Missing content</strong>
          <p>Complete the highlighted intake fields or upload the files that contain the missing information.</p>
          <ul className="missing-list">
            {missingFindings.map((finding, index) => (
              <li key={`${finding.section}-${finding.field}-${index}`}>
                <strong>{finding.section}</strong>
                <span>{finding.message}</span>
              </li>
            ))}
          </ul>
          <button className="button" onClick={onDismissMissingNotice}>Dismiss</button>
        </section>
      )}

      <section className="form-section panel" id="project-basics">
        <h3>Project basics</h3>
        <div className="form-grid">
          <Field required label="Project name" value={project.name} onChange={(value) => set("name", value)} />
          <Field required label="Unit / service area" value={project.unit} onChange={(value) => set("unit", value)} />
          <fieldset className="field wide choice-field">
            <legend>Project type</legend>
            <div className="choice-options">
              {([["general", "New Deliverable"], ["process", "Process Improvement"]] as const).map(([value, label]) => (
                <label className={`choice-option ${project.projectType === value ? "selected" : ""}`} key={value}>
                  <input type="radio" name="project-type" checked={project.projectType === value} onChange={() => set("projectType", value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field required wide label="Overall goal" value={project.goal} onChange={(value) => set("goal", value)} />
          <Field required wide type="textarea" label="Deliverables" value={project.deliverables} onChange={(value) => set("deliverables", value)} />
          <Field required wide type="textarea" label="Business case / purpose" value={project.businessCase} onChange={(value) => set("businessCase", value)} />
          <Field required wide type="textarea" label="Measurable benefit" value={project.measurableBenefit} onChange={(value) => set("measurableBenefit", value)} />
        </div>
      </section>

      <section className="form-section panel" id="schedule-and-sponsorship">
        <h3>Schedule and sponsorship</h3>
        <div className="form-grid">
          <Field required type="date" label="Start date" value={project.startDate} onChange={(value) => set("startDate", value)} />
          <Field required type="date" label="Target close date" value={project.targetClose} min={project.startDate} error={dateRangeError} onChange={(value) => set("targetClose", value)} />
          <Field required label="Team sponsor" value={project.sponsor} onChange={(value) => set("sponsor", value)} />
          <Field label="Sponsor email" value={project.sponsorEmail} onChange={(value) => set("sponsorEmail", value)} placeholder="name@ucsd.edu" />
        </div>
      </section>

      <section className="form-section panel" id="source-files-and-notes">
        <h3>Source files and notes</h3>
        <label className="upload-drop">
          <Paperclip size={16} />
          <span>Add source files</span>
          <input
            type="file"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files || []).map((file) => ({
                id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: file.name,
                size: file.size,
              }));
              set("sourceFiles", [...project.sourceFiles, ...files]);
              event.target.value = "";
            }}
          />
        </label>
        {project.sourceFiles.length > 0 && (
          <ul className="source-list">
            {project.sourceFiles.map((file) => (
              <li key={file.id}>
                <span>{file.name}</span>
                <button
                  className="button icon"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => set("sourceFiles", project.sourceFiles.filter((item) => item.id !== file.id))}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="form-grid" style={{ marginTop: 14 }}>
          <label className="field wide">
            <span>Additional information</span>
            <textarea
              className="input"
              value={project.additionalInfo}
              onChange={(event) => set("additionalInfo", event.target.value)}
              placeholder="Add context, links, constraints, or notes"
            />
          </label>
        </div>
      </section>

      <section className="form-section panel" id="team-and-task-ownership">
        <h3>Team and task ownership</h3>
        <div className="item-list">
          {project.team.map((member) => (
            <ItemCard
              key={member.id}
              title={member.name}
              onRemove={() => set("team", project.team.filter((item) => item.id !== member.id))}
            >
              <div className="four-grid">
                <Field label="Name" value={member.name} onChange={(value) => set("team", project.team.map((item) => item.id === member.id ? { ...item, name: value } : item))} />
                <Field label="Role" value={member.role} onChange={(value) => set("team", project.team.map((item) => item.id === member.id ? { ...item, role: value } : item))} />
                <Field label="Tasks managed" value={member.taskTypes} onChange={(value) => set("team", project.team.map((item) => item.id === member.id ? { ...item, taskTypes: value } : item))} />
                <Field label="Tasks supported" value={member.supports} onChange={(value) => set("team", project.team.map((item) => item.id === member.id ? { ...item, supports: value } : item))} />
              </div>
            </ItemCard>
          ))}
          <button
            className="button"
            onClick={() => set("team", [...project.team, { id: `team-${project.team.length + 1}-${Date.now()}`, name: "", role: "", taskTypes: "", supports: "" }])}
          >
            <Plus size={15} /> Add team member
          </button>
        </div>
      </section>

      <section className="form-section panel" id="known-stakeholders">
        <h3>Known stakeholders</h3>
        <div className="item-list">
          {project.stakeholders.map((stakeholder) => (
            <ItemCard
              key={stakeholder.id}
              title={stakeholder.name}
              onRemove={() => set("stakeholders", project.stakeholders.filter((item) => item.id !== stakeholder.id))}
            >
              <div className="four-grid">
                <Field label="Name or group" value={stakeholder.name} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, name: value } : item))} />
                <Field label="Function" value={stakeholder.group} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, group: value } : item))} />
                <Field type="select" label="Influence" value={stakeholder.influence} options={["High", "Medium", "Low"]} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, influence: value as typeof stakeholder.influence } : item))} />
                <Field type="select" label="Interest" value={stakeholder.interest} options={["High", "Medium", "Low"]} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, interest: value as typeof stakeholder.interest } : item))} />
                <Field type="select" label="Engagement" value={stakeholder.engagement} options={["Champion", "Supportive", "Neutral", "Skeptical", "Unknown"]} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, engagement: value as typeof stakeholder.engagement } : item))} />
                <Field label="Contact / channel" value={stakeholder.contact} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, contact: value } : item))} />
                <Field wide label="Outreach notes / next step" value={stakeholder.notes} onChange={(value) => set("stakeholders", project.stakeholders.map((item) => item.id === stakeholder.id ? { ...item, notes: value } : item))} />
              </div>
            </ItemCard>
          ))}
          <button
            className="button"
            onClick={() => set("stakeholders", [...project.stakeholders, { id: `stake-${Date.now()}`, name: "", group: "", influence: "", interest: "", engagement: "Unknown", contact: "", notes: "" }])}
          >
            <Handshake size={15} /> Add stakeholder
          </button>
        </div>
      </section>

      <section className="form-section panel" id="major-milestones">
        <h3>Major milestones</h3>
        <div className="item-list">
          {project.milestones.map((milestone) => (
            <ItemCard
              key={milestone.id}
              title={milestone.name}
              onRemove={() => set("milestones", project.milestones.filter((item) => item.id !== milestone.id))}
            >
              <div className="four-grid">
                <Field label="Milestone" value={milestone.name} onChange={(value) => set("milestones", project.milestones.map((item) => item.id === milestone.id ? { ...item, name: value } : item))} />
                <Field type="date" label="Start" value={milestone.startDate} onChange={(value) => set("milestones", project.milestones.map((item) => item.id === milestone.id ? { ...item, startDate: value } : item))} />
                <Field type="date" label="Due" value={milestone.dueDate} onChange={(value) => set("milestones", project.milestones.map((item) => item.id === milestone.id ? { ...item, dueDate: value } : item))} />
                <Field label="Owner" value={milestone.owner} onChange={(value) => set("milestones", project.milestones.map((item) => item.id === milestone.id ? { ...item, owner: value } : item))} />
              </div>
            </ItemCard>
          ))}
          <button
            className="button"
            onClick={() => set("milestones", [...project.milestones, { id: `mile-${Date.now()}`, name: "", startDate: "", dueDate: "", owner: "" }])}
          >
            <CalendarClock size={15} /> Add milestone
          </button>
        </div>
      </section>

      <section className="form-section panel" id="raci-assignments">
        <h3>RACI assignments</h3>
        <div className="item-list">
          {project.raci.map((row) => (
            <ItemCard
              key={row.id}
              title={row.activity}
              onRemove={() => set("raci", project.raci.filter((item) => item.id !== row.id))}
            >
              <div className="form-grid">
                <Field label="Activity" value={row.activity} onChange={(value) => set("raci", project.raci.map((item) => item.id === row.id ? { ...item, activity: value } : item))} />
              </div>
              <div className="four-grid">
                {project.team.map((member) => (
                  <label className="field" key={member.name}>
                    <span>{member.name || "Unassigned"}</span>
                    <select
                      className="input"
                      value={row.assignments[member.name] || ""}
                      onChange={(event) => set("raci", project.raci.map((item) => item.id === row.id ? { ...item, assignments: { ...item.assignments, [member.name]: event.target.value } } : item))}
                    >
                      <option value="">Not assigned</option>
                      {["R", "A", "C", "I"].map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </ItemCard>
          ))}
          <button
            className="button"
            disabled={project.team.length === 0}
            onClick={() => set("raci", [...project.raci, { id: `raci-${Date.now()}`, activity: "", assignments: {} }])}
          >
            <ListChecks size={15} /> Add RACI activity
          </button>
        </div>
      </section>

      <section className="form-section panel" id="raid-log">
        <h3>RAID log</h3>
        <div className="item-list">
          {project.raid.map((item) => (
            <ItemCard
              key={item.id}
              title={`${item.type}: ${item.description}`}
              onRemove={() => set("raid", project.raid.filter((entry) => entry.id !== item.id))}
            >
              <div className="five-grid">
                <Field type="select" label="Type" value={item.type} options={["Risk", "Assumption", "Issue", "Dependency"]} onChange={(value) => set("raid", project.raid.map((entry) => entry.id === item.id ? { ...entry, type: value as RaidType } : entry))} />
                <Field label="Owner" value={item.owner} onChange={(value) => set("raid", project.raid.map((entry) => entry.id === item.id ? { ...entry, owner: value } : entry))} />
                <Field type="select" label="Status" value={item.status} options={["Open", "Mitigating", "Closed"]} onChange={(value) => set("raid", project.raid.map((entry) => entry.id === item.id ? { ...entry, status: value as typeof item.status } : entry))} />
                <Field wide type="textarea" label="Description" value={item.description} onChange={(value) => set("raid", project.raid.map((entry) => entry.id === item.id ? { ...entry, description: value } : entry))} />
                <Field wide type="textarea" label="Response / mitigation" value={item.response} onChange={(value) => set("raid", project.raid.map((entry) => entry.id === item.id ? { ...entry, response: value } : entry))} />
              </div>
            </ItemCard>
          ))}
          <button
            className="button"
            onClick={() => set("raid", [...project.raid, { id: `raid-${Date.now()}`, type: "Risk", description: "", owner: "", status: "Open", response: "" }])}
          >
            <ShieldCheck size={15} /> Add RAID item
          </button>
        </div>
      </section>

      <section className="form-section panel" id="lessons-learned-and-meeting-notes">
        <h3>Lessons learned and meeting notes</h3>
        <div className="form-grid">
          <Field required wide type="textarea" label="Lessons from previous or similar projects" value={project.lessonsLearned} onChange={(value) => set("lessonsLearned", value)} />
          <Field wide type="textarea" label="Intake meeting notes" value={project.meetingNotes} onChange={(value) => set("meetingNotes", value)} />
        </div>
      </section>

      {project.projectType === "process" && (
        <>
          <section className="form-section panel" id="sipoc">
            <h3>SIPOC</h3>
            <div className="form-grid">
              <Field required label="Supplier" value={project.sipoc.supplier} onChange={(value) => set("sipoc", { ...project.sipoc, supplier: value })} />
              <Field required label="Input" value={project.sipoc.input} onChange={(value) => set("sipoc", { ...project.sipoc, input: value })} />
              <Field required wide type="textarea" label="Process" value={project.sipoc.process} onChange={(value) => set("sipoc", { ...project.sipoc, process: value })} />
              <Field required label="Output" value={project.sipoc.output} onChange={(value) => set("sipoc", { ...project.sipoc, output: value })} />
              <Field required label="Customer" value={project.sipoc.customer} onChange={(value) => set("sipoc", { ...project.sipoc, customer: value })} />
            </div>
          </section>

          <section className="form-section panel" id="dmaic-project-charter-summary">
            <h3>DMAIC project charter summary</h3>
            <div className="form-grid">
              <Field required wide type="textarea" label="Define" value={project.dmaic.define} onChange={(value) => set("dmaic", { ...project.dmaic, define: value })} />
              <Field wide type="textarea" label="Measure" value={project.dmaic.measure} onChange={(value) => set("dmaic", { ...project.dmaic, measure: value })} />
              <Field wide type="textarea" label="Analyze" value={project.dmaic.analyze} onChange={(value) => set("dmaic", { ...project.dmaic, analyze: value })} />
              <Field wide type="textarea" label="Improve" value={project.dmaic.improve} onChange={(value) => set("dmaic", { ...project.dmaic, improve: value })} />
              <Field wide type="textarea" label="Control" value={project.dmaic.control} onChange={(value) => set("dmaic", { ...project.dmaic, control: value })} />
            </div>
          </section>

          <section className="form-section panel">
            <h3>LSS project checklist</h3>
            <ul className="check-list">
              {project.lssChecklist.map((item) => (
                <li className="check-item" key={item.id}>
                  <input
                    id={item.id}
                    type="checkbox"
                    checked={item.complete}
                    onChange={(event) => set("lssChecklist", project.lssChecklist.map((entry) => entry.id === item.id ? { ...entry, complete: event.target.checked } : entry))}
                  />
                  <div className="field">
                    <label htmlFor={item.id}>{item.phase}: {item.item}</label>
                    <input
                      className="input"
                      value={item.notes}
                      placeholder="Evidence, link, or follow-up"
                      onChange={(event) => set("lssChecklist", project.lssChecklist.map((entry) => entry.id === item.id ? { ...entry, notes: event.target.value } : entry))}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <div className="inline-actions">
        <button className="button primary" onClick={onGenerateDrafts}>
          <ClipboardList size={15} /> Create first drafts
        </button>
      </div>
    </div>
  );
}
