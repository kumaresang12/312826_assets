import type { ProjectStatus, UserStatus, UserRole } from "../types";

interface StatusBadgeProps {
  status: ProjectStatus | UserStatus;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const getLabel = () => {
    switch (status) {
      case "on_track":
        return "On track";
      case "at_risk":
        return "At risk";
      case "overdue":
        return "Overdue";
      case "planning":
        return "Planning";
      case "active":
        return "Active";
      case "pending":
        return "Pending";
      default:
        return status;
    }
  };

  const getClassName = () => {
    switch (status) {
      case "on_track":
        return "on-track";
      case "at_risk":
        return "at-risk";
      case "overdue":
        return "overdue";
      case "planning":
        return "planning";
      case "active":
        return "active";
      case "pending":
        return "pending";
      default:
        return "";
    }
  };

  return (
    <span className={`status-badge ${getClassName()}`}>{getLabel()}</span>
  );
}

interface RoleBadgeProps {
  role: UserRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <span className={`role-badge ${role}`}>
      {role === "admin" ? "Admin" : "Member"}
    </span>
  );
}
