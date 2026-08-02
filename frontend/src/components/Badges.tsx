import type { Priority, Status, Availability, TaskStatus } from "../types";

interface PriorityBadgeProps {
  priority: Priority;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const className = `badge badge-${priority.toLowerCase()}`;
  return <span className={className}>{priority}</span>;
}

interface StatusBadgeProps {
  status: Status;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const classMap: Record<Status, string> = {
    Open: "badge-open",
    "In Progress": "badge-in-progress",
    Resolved: "badge-resolved",
    Closed: "badge-closed",
  };
  return <span className={`badge ${classMap[status]}`}>{status}</span>;
}

interface AvailabilityBadgeProps {
  availability: Availability;
}

export function AvailabilityBadge({ availability }: AvailabilityBadgeProps) {
  const classMap: Record<Availability, string> = {
    Available: "badge-available",
    Busy: "badge-busy",
    "On Leave": "badge-on-leave",
    Unavailable: "badge-on-leave",
  };
  return <span className={`badge ${classMap[availability]}`}>{availability}</span>;
}

interface TaskStatusBadgeProps {
  status: TaskStatus;
}

export function TaskStatusBadge({ status }: TaskStatusBadgeProps) {
  const classMap: Record<TaskStatus, string> = {
    "Mark as Completed": "review",
    Completed: "approval",
    "Input Required": "input-required",
    "In Progress": "review",
    Pending: "review",
    Review: "review",
    Approval: "approval",
  };
  return <span className={`worklist-task ${classMap[status]}`}>{status}</span>;
}
