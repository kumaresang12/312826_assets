import { SLAStatus } from "../../types";

interface SLABadgeProps {
  status: SLAStatus;
  breachAt?: string | null;
}

const slaConfig: Record<SLAStatus, { label: string; className: string }> = {
  "On Track": {
    label: "On Track",
    className: "sla-badge-on-track",
  },
  "At Risk": {
    label: "At Risk",
    className: "sla-badge-at-risk",
  },
  Breached: {
    label: "Breached",
    className: "sla-badge-breached",
  },
  Met: {
    label: "Met",
    className: "sla-badge-met",
  },
  "No SLA": {
    label: "No SLA",
    className: "sla-badge-no-sla",
  },
};

function formatTimeRemaining(breachAt: string): string {
  const breach = new Date(breachAt);
  const now = new Date();
  const diff = breach.getTime() - now.getTime();
  
  if (diff <= 0) return "Overdue";
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  
  return `${hours}h ${minutes}m`;
}

export function SLABadge({ status, breachAt }: SLABadgeProps) {
  const config = slaConfig[status];
  const timeInfo = breachAt && status !== "Met" && status !== "No SLA" 
    ? ` (${formatTimeRemaining(breachAt)})`
    : "";
  
  return (
    <span className={`badge ${config.className}`}>
      {config.label}{timeInfo}
    </span>
  );
}
