export type LibraryDocumentStatus = "Ready" | "Indexing" | "Needs review"

export type LibraryDocument = {
  id: string
  name: string
  source: "Upload" | "Google Drive" | "Notion"
  owner: string
  access: "HR leadership" | "People team" | "Managers"
  status: LibraryDocumentStatus
  lastIndexed: string
  pages: number
  summary: string
}

export const demoLibraryDocuments: LibraryDocument[] = [
  {
    id: "doc-retention-q2",
    name: "Retention analysis Q2.pdf",
    source: "Upload",
    owner: "People Analytics",
    access: "HR leadership",
    status: "Ready",
    lastIndexed: "8 minutes ago",
    pages: 42,
    summary: "Quarterly attrition drivers, manager patterns, and cohort risks.",
  },
  {
    id: "doc-handbook-2026",
    name: "Employee handbook 2026.pdf",
    source: "Google Drive",
    owner: "People Operations",
    access: "People team",
    status: "Ready",
    lastIndexed: "2 hours ago",
    pages: 118,
    summary: "Current workplace policies, benefits, leave, and conduct guidance.",
  },
  {
    id: "doc-manager-framework",
    name: "Manager capability framework.pdf",
    source: "Notion",
    owner: "Talent Development",
    access: "Managers",
    status: "Ready",
    lastIndexed: "Yesterday",
    pages: 36,
    summary: "Expected manager behaviors across each leadership level.",
  },
  {
    id: "doc-compensation-review",
    name: "Compensation review guidelines.pdf",
    source: "Google Drive",
    owner: "Total Rewards",
    access: "HR leadership",
    status: "Needs review",
    lastIndexed: "3 days ago",
    pages: 28,
    summary: "Calibration rules and decision criteria for the annual cycle.",
  },
  {
    id: "doc-engagement-themes",
    name: "Engagement survey themes.pdf",
    source: "Upload",
    owner: "Employee Experience",
    access: "People team",
    status: "Indexing",
    lastIndexed: "Processing now",
    pages: 64,
    summary: "Qualitative themes and sentiment from the latest engagement survey.",
  },
  {
    id: "doc-workforce-plan",
    name: "FY27 workforce plan.pdf",
    source: "Notion",
    owner: "Workforce Planning",
    access: "HR leadership",
    status: "Ready",
    lastIndexed: "5 days ago",
    pages: 51,
    summary: "Approved headcount assumptions, critical roles, and hiring sequence.",
  },
]
