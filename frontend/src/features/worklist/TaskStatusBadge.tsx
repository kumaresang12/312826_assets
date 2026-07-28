import type { TaskStatus } from "../../types";

function statusClass(status: TaskStatus): string {
  if (status === "Input Required") {
    return "status-input-required";
  }
  return `status-${status.toLowerCase()}`;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`status-badge ${statusClass(status)}`} aria-label={`Status: ${status}`}>
      <span className="status-dot" />
      <span>{status}</span>
    </span>
  );
}
