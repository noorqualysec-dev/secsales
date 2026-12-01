import type { Lead } from "@/app/types";

export const PIPELINE_LEAD_STATUSES = [
  "New",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export type PipelineLeadStatus = (typeof PIPELINE_LEAD_STATUSES)[number];
export type LeadBoardColumn = PipelineLeadStatus;
export type LeadOutcome = "open" | "won" | "lost" | "cancelled";

const PIPELINE_STATUS_SET = new Set<string>(PIPELINE_LEAD_STATUSES);

export function normalizePipelineLeadStatus(statusRaw: unknown): PipelineLeadStatus {
  const status = String(statusRaw ?? "").trim();
  if (!status) return "New";
  if (PIPELINE_STATUS_SET.has(status)) {
    return status as PipelineLeadStatus;
  }
  return "New";
}

export function getLeadOutcome(lead: Partial<Lead>): LeadOutcome {
  const stage = (lead.Stage || lead.stage || "").toLowerCase();
  if (stage === "won") return "won";
  if (stage === "lost") return "lost";
  return "open";
}

export function getLeadStage(lead: Partial<Lead>): PipelineLeadStatus {
  return normalizePipelineLeadStatus(lead.Stage || lead.stage);
}

export function getLeadBoardColumn(lead: Partial<Lead>): LeadBoardColumn {
  return getLeadStage(lead);
}
