import { useState } from "react";
import { ChevronRight, Check } from "lucide-react";
import type { Client, Project, Step, Task, TaskStatus } from "../types";

interface ClientSectionProps {
  client: Client;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const getStatusClass = () => {
    switch (status) {
      case "Review":
        return "review";
      case "Completed":
        return "completed";
      case "Input Required":
        return "input-required";
      case "Approval":
        return "approval";
      default:
        return "";
    }
  };

  return <span className={`status-badge ${getStatusClass()}`}>{status}</span>;
}

interface TaskTableProps {
  steps: Step[];
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

function TaskTable({ steps, onStatusChange }: TaskTableProps) {
  return (
    <table className="task-table">
      <thead>
        <tr>
          <th style={{ width: "35%" }}>Step</th>
          <th style={{ width: "25%" }}>Task</th>
          <th style={{ width: "20%" }}>Status</th>
          <th style={{ width: "20%" }}></th>
        </tr>
      </thead>
      <tbody>
        {steps.map((step) =>
          step.tasks.map((task: Task) => (
            <tr key={task.id}>
              <td>
                <div className="step-cell">
                  <span className="step-name">{step.name}</span>
                  {step.phase && <span className="step-phase">{step.phase}</span>}
                </div>
              </td>
              <td>
                <span className="task-name">{task.name}</span>
              </td>
              <td>
                <StatusBadge status={task.status} />
              </td>
              <td className="action-cell">
                {task.status !== "Completed" && (
                  <button
                    className="action-btn"
                    onClick={() => onStatusChange(task.id, "Completed")}
                  >
                    <Check size={12} style={{ marginRight: 4 }} />
                    Mark as Completed
                  </button>
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

interface ProjectSectionProps {
  project: Project;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

function ProjectSection({ project, onStatusChange }: ProjectSectionProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="project-section">
      <div className="project-header" onClick={() => setExpanded(!expanded)}>
        <ChevronRight
          className={`project-expand-icon ${expanded ? "expanded" : ""}`}
          size={18}
        />
        <span className="project-name">{project.name}</span>
        <span className="project-meta">
          {project.step_count} step{project.step_count !== 1 ? "s" : ""} · {project.task_count} task{project.task_count !== 1 ? "s" : ""}
        </span>
      </div>
      {expanded && (
        <div className="project-content">
          <TaskTable steps={project.steps} onStatusChange={onStatusChange} />
        </div>
      )}
    </div>
  );
}

export default function ClientSection({
  client,
  onStatusChange,
}: ClientSectionProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="client-section">
      <div className="client-header" onClick={() => setExpanded(!expanded)}>
        <ChevronRight
          className={`client-expand-icon ${expanded ? "expanded" : ""}`}
          size={20}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">
          {client.project_count} project{client.project_count !== 1 ? "s" : ""} · {client.task_count} task{client.task_count !== 1 ? "s" : ""}
        </span>
      </div>
      {expanded && (
        <div className="client-content">
          {client.projects.map((project) => (
            <ProjectSection
              key={project.id}
              project={project}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
