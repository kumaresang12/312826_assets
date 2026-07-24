import { RequestStatus } from "../../types";

interface StatusBadgeProps {
  status: RequestStatus;
}

const statusConfig: Record<RequestStatus, { label: string; className: string }> = {
  Open: {
    label: "Open",
    className: "status-badge-open",
  },
  "In Progress": {
    label: "In Progress",
    className: "status-badge-in-progress",
  },
  Pending: {
    label: "Pending",
    className: "status-badge-pending",
  },
  Resolved: {
    label: "Resolved",
    className: "status-badge-resolved",
  },
  Closed: {
    label: "Closed",
    className: "status-badge-closed",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span className={`badge ${config.className}`}>{config.label}</span>
  );
}
