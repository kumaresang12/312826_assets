import type { ProjectStatus, UserRole, UserStatus } from "../types";

interface StatusBadgeProps {
  status: ProjectStatus | UserRole | UserStatus;
}

const statusLabels: Record<string, string> = {
  on_track: "On track",
  at_risk: "At risk",
  overdue: "Overdue",
  planning: "Planning",
  active: "Active",
  pending: "Pending",
  inactive: "Inactive",
  admin: "Admin",
  member: "Member",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`status-badge ${status}`}>
      {statusLabels[status] || status}
    </span>
  );
}
