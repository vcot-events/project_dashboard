import * as XLSX from "xlsx";
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  WidthType,
} from "docx";
import type { Project } from "./types";
import { slug } from "./utils";

type Workbook = XLSX.WorkBook;

function templatePath(name: string) {
  return `${import.meta.env.BASE_URL}templates/${name}`;
}

function sheetRange(workbook: Workbook, sheetName: string, rows: unknown[][], origin: string) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Missing sheet: ${sheetName}`);
  XLSX.utils.sheet_add_aoa(sheet, rows, { origin });
}

async function readWorkbook(path: string): Promise<Workbook> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load template: ${path}`);
  const buffer = await response.arrayBuffer();
  return XLSX.read(buffer, { type: "array", cellStyles: true, cellDates: true });
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function saveWorkbook(workbook: Workbook, filename: string) {
  const data = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  saveBlob(new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
}

function saveAoaWorkbook(sheetName: string, rows: unknown[][], filename: string) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), sheetName);
  return saveWorkbook(workbook, filename);
}

export async function exportSipocTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("0. TEMPLATE_SIPOC (1).xlsx"));
  sheetRange(workbook, "Template", [[`SIPOC: ${project.name || "Untitled Project"}`]], "A1");
  const sipocFields = [project.sipoc.supplier, project.sipoc.input, project.sipoc.process, project.sipoc.output, project.sipoc.customer];
  ["A4", "C4", "E4", "G4", "I4"].forEach((cell, index) => sheetRange(workbook, "Template", [[sipocFields[index]]], cell));
  await saveWorkbook(workbook, `${slug(project.name)}-sipoc.xlsx`);
}

export async function exportDmaicTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("DMAIC_Template.xlsx"));
  const define = workbook.Sheets["1. Define"];
  if (!define) throw new Error("Define phase is missing from the DMAIC template");
  sheetRange(workbook, "1. Define", [[project.name || "Untitled Project"]], "C4");
  sheetRange(workbook, "1. Define", [[project.sponsor || "[Name]"]], "C5");
  sheetRange(workbook, "1. Define", [[project.startDate || "[mm/dd/yyyy]", "", "", project.targetClose || "[mm/dd/yyyy]"]], "C6");
  sheetRange(workbook, "1. Define", [[project.businessCase || project.goal || "[Problem statement]"]], "A8");
  sheetRange(workbook, "1. Define", [[project.goal || "[Goal statement]"]], "A10");
  await saveWorkbook(workbook, `${slug(project.name)}-dmaic-template.xlsx`);
}

export async function exportDmaicStepsTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("DMAIC STEPS_Template.xlsx"));
  const define = workbook.Sheets["1. Define"];
  if (!define) throw new Error("Define phase is missing from the DMAIC steps template");
  sheetRange(workbook, "1. Define", [[project.name || "Untitled Project"]], "C4");
  sheetRange(workbook, "1. Define", [[project.businessCase || project.goal || "[Problem statement]"]], "A8");
  sheetRange(workbook, "1. Define", [[project.goal || "[Goal statement]"]], "A10");
  await saveWorkbook(workbook, `${slug(project.name)}-dmaic-steps.xlsx`);
}

export async function exportLssChecklistTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("LSS_Project_Checklist_OnePage.xlsx"));
  const sheetName = "LSS Project Checklist";
  sheetRange(workbook, sheetName, [[`LEAN SIX SIGMA PROCESS IMPROVEMENT PROJECT — ${project.name || "Untitled Project"}`]], "A1");
  await saveWorkbook(workbook, `${slug(project.name)}-lss-project-checklist.xlsx`);
}

export async function exportRasciTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("2. RASCI_Template.xlsx"));
  const rows = project.raci.map((row) => [
    row.activity,
    ...project.team.slice(0, 7).map((member) => row.assignments[member.name] || ""),
  ]);
  sheetRange(workbook, "RACI", rows, "B3");
  await saveWorkbook(workbook, `${slug(project.name)}-rasci.xlsx`);
}

export async function exportRaciWorkbook(project: Project) {
  const rows = [
    ["Activity", ...project.team.map((member) => `${member.name || "Unassigned"} (${member.role || "[MISSING]"})`)],
    ...project.raci.map((row) => [
      row.activity,
      ...project.team.map((member) => row.assignments[member.name] || ""),
    ]),
  ];
  await saveAoaWorkbook("RACI", rows, `${slug(project.name)}-raci.xlsx`);
}

export async function exportRaidTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("4. RAID_Template.xlsx"));
  const rows = project.raid.map((item) => [
    item.type,
    project.unit,
    item.description,
    project.startDate,
    "",
    "",
    "",
    item.owner,
    item.response,
    item.status,
    "",
  ]);
  sheetRange(workbook, "Sheet1", rows, "A2");
  await saveWorkbook(workbook, `${slug(project.name)}-raid.xlsx`);
}

export async function exportStakeholderTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("5. Stakeholders and Outreach Log.xls"));
  const sheet = workbook.Sheets["Stakeholder Analysis"];
  if (!sheet) throw new Error("Stakeholder Analysis sheet is missing");
  XLSX.utils.sheet_add_aoa(sheet, [[project.name || "Untitled Project"]], { origin: "B1" });
  XLSX.utils.sheet_add_aoa(sheet, [[project.sponsor]], { origin: "B3" });
  const rows = project.stakeholders.map((stakeholder) => [
    "",
    stakeholder.group,
    [stakeholder.name, stakeholder.contact].filter(Boolean).join(" - "),
    stakeholder.influence,
    stakeholder.engagement,
    stakeholder.interest,
    stakeholder.influence,
    stakeholder.notes,
    stakeholder.engagement,
    stakeholder.notes,
  ]);
  XLSX.utils.sheet_add_aoa(sheet, rows, { origin: "A4" });
  await saveWorkbook(workbook, `${slug(project.name)}-stakeholders.xlsx`);
}

export async function exportLessonsTemplate(project: Project) {
  const workbook = await readWorkbook(templatePath("7. Lessons_Learned_Template.xlsx"));
  sheetRange(workbook, "Lessons Learned", [[project.startDate, project.unit, project.projectType, project.lessonsLearned, project.measurableBenefit, project.additionalInfo]], "B4");
  await saveWorkbook(workbook, `${slug(project.name)}-lessons-learned.xlsx`);
}

export async function exportLssChecklistWorkbook(project: Project) {
  const rows = [
    ["Phase", "Checklist item", "Complete", "Notes"],
    ...project.lssChecklist.map((item) => [item.phase, item.item, item.complete ? "Yes" : "No", item.notes]),
  ];
  await saveAoaWorkbook("LSS Checklist", rows, `${slug(project.name)}-lss-checklist.xlsx`);
}

function docParagraph(label: string, value: string) {
  return [
    new Paragraph({ text: label, heading: HeadingLevel.HEADING_3 }),
    new Paragraph(value || "[MISSING]"),
  ];
}

function docCell(text: string, width = 25) {
  return new TableCell({ width: { size: width, type: WidthType.PERCENTAGE }, children: [new Paragraph(text)] });
}

function docTable(headers: string[], rows: string[][]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ children: headers.map((header) => docCell(header, Math.floor(100 / headers.length))) }),
      ...rows.map((row) => new TableRow({ children: row.map((cell) => docCell(cell, Math.floor(100 / row.length))) })),
    ],
  });
}

function docChildren(title: string, blocks: Array<Array<Paragraph | Table> | Paragraph | Table>) {
  return [
    new Paragraph({ text: title, heading: HeadingLevel.HEADING_1 }),
    ...blocks.flat(),
  ];
}

export async function exportCharterDocx(project: Project) {
  const children = docChildren("Project Charter", [
    docParagraph("Project Title", project.name),
    docParagraph("Project Scope Abstract", project.goal),
    docParagraph("Project Description / Deliverables", project.deliverables),
    docParagraph("Project Objectives", project.measurableBenefit),
    docParagraph("Work Site", project.unit),
    docParagraph("Pre-assigned Resources", project.additionalInfo),
    docTable(
      ["Name", "Title", "Organization"],
      project.team.map((member) => [member.name, member.role, project.unit]),
    ),
    docTable(
      ["Description", "Due Date"],
      project.milestones.map((milestone) => [milestone.name, milestone.dueDate]),
    ),
    docParagraph("Assumptions", project.businessCase),
    docParagraph("High Level Project Risks", project.raid.map((item) => `${item.type}: ${item.description}`).join("\n")),
    docParagraph("Stakeholders Main Expectations", project.stakeholders.map((item) => `${item.name}: ${item.notes}`).join("\n")),
    docParagraph("Success Criteria", project.measurableBenefit),
    docParagraph("Main Lessons Learned Applied", project.lessonsLearned),
    docParagraph("Recordkeeping/Documentation Location", project.sourceFiles.map((file) => file.name).join(", ")),
  ]);
  const doc = new Document({ sections: [{ children }] });
  saveBlob(await Packer.toBlob(doc), `${slug(project.name)}-charter.docx`);
}

export async function exportCommsDocx(project: Project) {
  const children = docChildren("Communications Plan", [
    docParagraph("Project", project.name),
    docParagraph("Project Sponsor", project.sponsor),
    docParagraph("Project Manager", project.team.find((member) => member.role.toLowerCase().includes("pm"))?.name || project.team[0]?.name || "[MISSING]"),
    docParagraph("Project Description", project.goal),
    docParagraph("Desired Communication Outcomes", project.deliverables),
    docTable(
      ["Audience", "Primary Concerns", "Communication Response", "Frequency", "Delivery Mechanism", "Responsible", "Expected Result"],
      project.stakeholders.map((stakeholder) => [
        stakeholder.name,
        stakeholder.notes,
        stakeholder.engagement,
        "As scheduled",
        stakeholder.contact || "Email",
        stakeholder.group,
        stakeholder.notes,
      ]),
    ),
  ]);
  const doc = new Document({ sections: [{ children }] });
  saveBlob(await Packer.toBlob(doc), `${slug(project.name)}-comms-plan.docx`);
}

export async function exportMaterialsDocx(project: Project) {
  const children = docChildren(project.name || "Untitled Project", [
    ...docParagraph("Index of Draft Project Materials", project.sourceFiles.map((file) => file.name).join("\n")),
    docTable(
      ["Linked Document", "Template"],
      [
        [`${slug(project.name)}-charter.docx`, "Project Charter"],
        [`${slug(project.name)}-rasci.xlsx`, "RASCI"],
        [`${slug(project.name)}-comms-plan.docx`, "Communications Plan"],
        [`${slug(project.name)}-raid.xlsx`, "RAID"],
        [`${slug(project.name)}-stakeholders.xlsx`, "Stakeholders and Outreach Log"],
        [`${slug(project.name)}-lessons-learned.xlsx`, "Lessons Learned"],
        ...(project.projectType === "process" || project.sipocRequested ? [[`${slug(project.name)}-sipoc.xlsx`, "SIPOC"]] : []),
      ],
    ),
  ]);
  const doc = new Document({ sections: [{ children }] });
  saveBlob(await Packer.toBlob(doc), `${slug(project.name)}-materials-index.docx`);
}
