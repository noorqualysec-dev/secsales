import type { Lead, LeadOutcome } from "@/app/types";

export const PIPELINE_LEAD_STATUSES = [
  "Lead Captured",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
] as const;

export type PipelineLeadStatus = (typeof PIPELINE_LEAD_STATUSES)[number];
export type LeadBoardColumn = PipelineLeadStatus | "Won" | "Lost";

const PIPELINE_STATUS_SET = new Set<string>(PIPELINE_LEAD_STATUSES);

export function normalizePipelineLeadStatus(statusRaw: unknown): PipelineLeadStatus {
  const status = String(statusRaw ?? "").trim();
  if (!status) return "Lead Captured";
  if (PIPELINE_STATUS_SET.has(status)) {
    return status as PipelineLeadStatus;
  }
  return "Lead Captured";
}

export function getLeadOutcome(
  lead: Pick<Lead, "status" | "outcome">
): LeadOutcome {
  if (lead.outcome === "won" || lead.outcome === "lost" || lead.outcome === "cancelled") {
    return lead.outcome;
  }
  return "open";
}

export function getLeadStage(
  lead: Pick<Lead, "status" | "lostAtStatus" | "wonAtStatus">
): PipelineLeadStatus {
  return normalizePipelineLeadStatus(lead.status);
}

export function getLeadBoardColumn(
  lead: Pick<Lead, "status" | "outcome" | "lostAtStatus" | "wonAtStatus">
): LeadBoardColumn {
  const outcome = getLeadOutcome(lead);
  if (outcome === "won") return "Won";
  if (outcome === "lost") return "Lost";
  return getLeadStage(lead);
}
