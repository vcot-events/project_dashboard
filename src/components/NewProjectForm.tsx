import { useState } from "react";
import { FileStack, Plus, X } from "lucide-react";
import { createProject, uid } from "../data";
import type { Project, ProjectType } from "../types";

interface NewProjectFormProps {
  onClose: () => void;
  onAdd: (project: Project) => void;
}

export default function NewProjectForm({ onClose, onAdd }: NewProjectFormProps) {
  const [name, setName] = useState("");
  const [fileCount, setFileCount] = useState(1);
  const [fileSlots, setFileSlots] = useState<Array<File | null>>([null]);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("general");

  function changeFileCount(nextCount: number) {
    const bounded = Math.max(1, Math.min(12, Number.isFinite(nextCount) ? nextCount : 1));
    setFileCount(bounded);
    setFileSlots((current) => {
      const next = [...current];
      while (next.length < bounded) next.push(null);
      return next.slice(0, bounded);
    });
  }

  function setSlot(index: number, file: File | null) {
    setFileSlots((current) => current.map((item, itemIndex) => itemIndex === index ? file : item));
  }

  function submit() {
    const project = createProject(name.trim());
    project.projectType = projectType;
    project.sourceFiles = fileSlots
      .filter(Boolean)
      .map((file) => ({ id: uid("file"), name: file!.name, size: file!.size }));
    project.additionalInfo = additionalInfo.trim();
    project.sipocRequested = projectType === "process";
    onAdd(project);
  }

  return (
    <div className="modal-backdrop">
      <section className="modal intake-modal" aria-labelledby="new-project-title">
        <header className="modal-head">
          <h2 id="new-project-title">Enter project</h2>
          <button className="button icon" onClick={onClose} aria-label="Close intake">
            <X size={16} />
          </button>
        </header>

        <label className="field">
          <span>Project name</span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter project name"
            autoFocus
          />
        </label>

        <div className="upload-block">
          <div className="upload-head">
            <span>Enter files</span>
            <label className="stepper">
              <button type="button" onClick={() => changeFileCount(fileCount - 1)} aria-label="Remove a file slot">
                -
              </button>
              <input
                type="number"
                min={1}
                max={12}
                value={fileCount}
                onChange={(event) => changeFileCount(Number(event.target.value))}
                aria-label="Number of file slots"
              />
              <button type="button" onClick={() => changeFileCount(fileCount + 1)} aria-label="Add a file slot">
                +
              </button>
            </label>
          </div>

          <div className="upload-grid">
            {Array.from({ length: fileCount }, (_, index) => (
              <label className="file-slot" key={index}>
                <FileStack size={15} />
                <span>{fileSlots[index] ? fileSlots[index]!.name : `File slot ${index + 1}`}</span>
                <input
                  type="file"
                  onChange={(event) => setSlot(index, event.target.files?.[0] || null)}
                />
              </label>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Additional information</span>
          <textarea
            className="input"
            value={additionalInfo}
            onChange={(event) => setAdditionalInfo(event.target.value)}
            placeholder="Add context, links, constraints, or notes"
          />
        </label>

        <fieldset className="field choice-field">
          <legend>Project type</legend>
          <div className="choice-options">
            {([["general", "New Deliverable"], ["process", "Process Improvement"]] as const).map(([value, label]) => (
              <label className={`choice-option ${projectType === value ? "selected" : ""}`} key={value}>
                <input type="radio" name="new-project-type" checked={projectType === value} onChange={() => setProjectType(value)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <footer className="modal-actions">
          <button className="button primary" disabled={!name.trim()} onClick={submit}>
            <Plus size={15} /> Add Project
          </button>
        </footer>
      </section>
    </div>
  );
}
