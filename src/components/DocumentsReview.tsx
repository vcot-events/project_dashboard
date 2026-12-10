import { Download, FileText } from "lucide-react";
import type { Project } from "../types";
import { projectQuality } from "../quality";
import {
  exportCharterDocx,
  exportCommsDocx,
  exportDmaicStepsTemplate,
  exportDmaicTemplate,
  exportLssChecklistTemplate,
  exportLessonsTemplate,
  exportMaterialsDocx,
  exportRaciWorkbook,
  exportRasciTemplate,
  exportRaidTemplate,
  exportSipocTemplate,
  exportStakeholderTemplate,
} from "../templateDocs";

function DocumentCard({
  title,
  format,
  incomplete = false,
  onDownload,
}: {
  title: string;
  format: string;
  incomplete?: boolean;
  onDownload: () => Promise<void>;
}) {
  return (
    <section className={`panel doc-card ${incomplete ? "incomplete" : "complete"}`}>
      <div className="doc-card-info">
        <span className="doc-icon"><FileText size={19} /></span>
        <div className="doc-card-label">
          <h3>{title}</h3>
          <span>{format}</span>
        </div>
      </div>
      <button className="button primary" onClick={onDownload}>
        <Download size={15} /> Download
      </button>
    </section>
  );
}

export default function DocumentsReview({ project }: { project: Project }) {
  const findings = projectQuality(project).findings;
  const hasFieldIssue = (...fields: string[]) => findings.some((finding) => finding.field && fields.includes(finding.field));
  const hasSectionIssue = (...sections: string[]) => findings.some((finding) => sections.includes(finding.section));
  const dmaicComplete = Object.values(project.dmaic).every((value) => value.trim().length > 0);

  return (
    <div className="doc-grid">
      <DocumentCard
        title={project.projectType === "process" ? "DMAIC charter" : "Project charter"}
        format="Word document · DOCX"
        incomplete={findings.length > 0}
        onDownload={() => exportCharterDocx(project)}
      />
      <DocumentCard title="RACI matrix" format="Spreadsheet · XLSX" incomplete={hasFieldIssue("RACI")} onDownload={() => exportRaciWorkbook(project)} />
      <DocumentCard title="RASCI matrix" format="Spreadsheet · XLSX" incomplete={hasFieldIssue("RACI")} onDownload={() => exportRasciTemplate(project)} />
      <DocumentCard title="RAID log" format="Spreadsheet · XLSX" incomplete={hasFieldIssue("RAID")} onDownload={() => exportRaidTemplate(project)} />
      <DocumentCard title="Stakeholder outreach log" format="Spreadsheet · XLSX" incomplete={hasFieldIssue("Stakeholders")} onDownload={() => exportStakeholderTemplate(project)} />
      <DocumentCard title="Communications plan" format="Word document · DOCX" incomplete={hasSectionIssue("Sponsorship", "Stakeholders")} onDownload={() => exportCommsDocx(project)} />
      <DocumentCard title="Lessons learned" format="Spreadsheet · XLSX" incomplete={hasSectionIssue("Lessons learned")} onDownload={() => exportLessonsTemplate(project)} />
      <DocumentCard title="Project materials index" format="Word document · DOCX" incomplete={project.sourceFiles.length === 0} onDownload={() => exportMaterialsDocx(project)} />
      {project.projectType === "process" && (
        <>
          <DocumentCard title="DMAIC project template" format="Spreadsheet · XLSX" incomplete={!dmaicComplete || hasSectionIssue("Project basics", "Schedule", "Sponsorship")} onDownload={() => exportDmaicTemplate(project)} />
          <DocumentCard title="DMAIC steps template" format="Spreadsheet · XLSX" incomplete={!dmaicComplete} onDownload={() => exportDmaicStepsTemplate(project)} />
          <DocumentCard title="SIPOC" format="Spreadsheet · XLSX" incomplete={hasSectionIssue("SIPOC")} onDownload={() => exportSipocTemplate(project)} />
          <DocumentCard title="LSS project checklist" format="One-page spreadsheet · XLSX" incomplete={project.lssChecklist.some((item) => !item.complete)} onDownload={() => exportLssChecklistTemplate(project)} />
        </>
      )}
    </div>
  );
}
