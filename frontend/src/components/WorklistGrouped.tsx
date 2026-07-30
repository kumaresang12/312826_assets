import { useState } from "react";
import type {
  ClientResponse,
  ProjectResponse,
  TaskResponse,
  TaskStatus,
} from "../types";
import { BASE } from "../api-client";

interface WorklistGroupedProps {
  clients: ClientResponse[];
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

function TaskRow({
  task,
  onMarkComplete,
  isUpdating,
}: {
  task: TaskResponse;
  onMarkComplete: (taskId: string) => void;
  isUpdating: boolean;
}) {
  return (
    <div className="task-row">
      <span className="task-step">{task.step}</span>
      <div className="task-name-cell">
        <span className={`status-indicator ${getStatusClass(task.status)}`} />
        <span className="task-name">{formatStatus(task.status)}</span>
      </div>
      <div className="task-actions">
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
            disabled={isUpdating}
          >
            {isUpdating ? "Updating..." : "Mark as Completed"}
          </button>
        )}
      </div>
    </div>
  );
}

function ProjectGroup({
  project,
  onMarkComplete,
  updatingTaskId,
}: {
  project: ProjectResponse;
  onMarkComplete: (taskId: string) => void;
  updatingTaskId: string | null;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="project-group">
      <div className="project-header" onClick={() => setExpanded(!expanded)}>
        <img
          src={`${BASE}/icons/svg-4.svg`}
          alt=""
          className={`project-expand-icon ${expanded ? "expanded" : ""}`}
          width="14"
          height="14"
        />
        <span className="project-name">{project.name}</span>
        <span className="project-meta">
          {project.stepCount} step{project.stepCount !== 1 ? "s" : ""} ·{" "}
          {project.taskCount} task{project.taskCount !== 1 ? "s" : ""}
        </span>
      </div>
      {expanded && (
        <>
          <div className="task-table-header">
            <span>STEP</span>
            <span>TASK</span>
            <span>STATUS</span>
          </div>
          {project.tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onMarkComplete={onMarkComplete}
              isUpdating={updatingTaskId === task.id}
            />
          ))}
        </>
      )}
    </div>
  );
}

function ClientGroup({
  client,
  onMarkComplete,
  updatingTaskId,
}: {
  client: ClientResponse;
  onMarkComplete: (taskId: string) => void;
  updatingTaskId: string | null;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="client-group">
      <div className="client-header" onClick={() => setExpanded(!expanded)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt=""
          className={`client-expand-icon ${expanded ? "expanded" : ""}`}
          width="16"
          height="16"
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">
          {client.projectCount} project{client.projectCount !== 1 ? "s" : ""} ·{" "}
          {client.taskCount} task{client.taskCount !== 1 ? "s" : ""}
        </span>
      </div>
      {expanded &&
        client.projects.map((project) => (
          <ProjectGroup
            key={project.id}
            project={project}
            onMarkComplete={onMarkComplete}
            updatingTaskId={updatingTaskId}
          />
        ))}
    </div>
  );
}

export default function WorklistGrouped({
  clients,
  onMarkComplete,
  isUpdating,
}: WorklistGroupedProps) {
  if (clients.length === 0) {
    return (
      <div className="worklist-card">
        <div className="empty-state">
          <h3 className="empty-state-title">No tasks assigned to you</h3>
          <p className="empty-state-text">
            When you have tasks, they will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-card">
      {clients.map((client) => (
        <ClientGroup
          key={client.id}
          client={client}
          onMarkComplete={onMarkComplete}
          updatingTaskId={isUpdating}
        />
      ))}
    </div>
  );
}
