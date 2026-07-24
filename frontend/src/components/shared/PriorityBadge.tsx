import { Priority } from "../../types";

interface PriorityBadgeProps {
  priority: Priority;
}

const priorityConfig: Record<Priority, { label: string; className: string }> = {
  Low: {
    label: "Low",
    className: "priority-badge-low",
  },
  Medium: {
    label: "Medium",
    className: "priority-badge-medium",
  },
  High: {
    label: "High",
    className: "priority-badge-high",
  },
  Critical: {
    label: "Critical",
    className: "priority-badge-critical",
  },
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  return (
    <span className={`badge ${config.className}`}>{config.label}</span>
  );
}
