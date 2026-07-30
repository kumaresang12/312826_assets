import type { FlatTaskResponse, TaskStatus } from "../types";
import { BASE } from "../api-client";

interface WorklistTableProps {
  tasks: FlatTaskResponse[];
  onMarkComplete: (taskId: string) => void;
  isUpdating: string | null;
}

function getStatusClass(status: TaskStatus): string {
  switch (status) {
    case "REVIEW":
      return "review";
    case "COMPLETED":
      return "completed";
    case "INPUT_REQUIRED":
      return "input-required";
    case "APPROVAL":
      return "approval";
    default:
      return "";
  }
}

function formatStatus(status: TaskStatus): string {
  switch (status) {
    case "REVIEW":
      return "Review";
    case "COMPLETED":
      return "Completed";
    case "INPUT_REQUIRED":
      return "Input Required";
    case "APPROVAL":
      return "Approval";
    default:
      return status;
  }
}

export default function WorklistTable({
  tasks,
  onMarkComplete,
  isUpdating,
}: WorklistTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="worklist-table">
        <div className="empty-state">
          <h3 className="empty-state-title">No tasks found</h3>
          <p className="empty-state-text">
            Try adjusting your filters or search query.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-table">
      <div className="table-header">
        <div className="table-header-cell">
          Client
          <img
            src={`${BASE}/icons/svg-61.svg`}
            alt=""
            width="12"
            height="12"
          />
        </div>
        <div className="table-header-cell">
          Project
          <img
            src={`${BASE}/icons/svg-61.svg`}
            alt=""
            width="12"
            height="12"
          />
        </div>
        <div className="table-header-cell">
          Step
          <img
            src={`${BASE}/icons/svg-61.svg`}
            alt=""
            width="12"
            height="12"
          />
        </div>
        <div className="table-header-cell">
          Task
          <img
            src={`${BASE}/icons/svg-61.svg`}
            alt=""
            width="12"
            height="12"
          />
        </div>
        <div className="table-header-cell">Status</div>
        <div className="table-header-cell"></div>
      </div>
      {tasks.map((task) => (
        <div key={task.id} className="table-row">
          <div className="table-cell client">{task.clientName}</div>
          <div className="table-cell">{task.projectName}</div>
          <div className="table-cell">{task.stepName}</div>
          <div className="table-cell status">
            <span className={`status-indicator ${getStatusClass(task.status)}`} />
            {formatStatus(task.status)}
          </div>
          <div className="table-cell">
            {task.status === "COMPLETED" ? (
              <span className="completed-badge">
                Completed
                <img
                  src={`${BASE}/icons/svg-66.svg`}
                  alt=""
                  width="13"
                  height="13"
                />
              </span>
            ) : (
              <button
                className="action-btn"
                onClick={() => onMarkComplete(task.id)}
                disabled={isUpdating === task.id}
              >
                {isUpdating === task.id ? "Updating..." : "Mark as Completed"}
              </button>
            )}
          </div>
          <div className="table-cell"></div>
        </div>
      ))}
    </div>
  );
}
