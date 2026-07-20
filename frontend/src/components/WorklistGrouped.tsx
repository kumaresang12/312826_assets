import { useState, useEffect } from "react";
import type { ClientGroup, TaskStatus } from "../types";
import { BASE } from "../api-client";

interface WorklistGroupedProps {
  groups: ClientGroup[];
  onMarkCompleted: (taskId: string) => void;
}

function WorklistGrouped({ groups, onMarkCompleted }: WorklistGroupedProps) {
  const [expandedClients, setExpandedClients] = useState<Set<string>>(
    new Set(groups.map((g) => g.client_id))
  );
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set()
  );

  // Keep clients expanded when groups change
  useEffect(() => {
    setExpandedClients(new Set(groups.map((g) => g.client_id)));
  }, [groups]);

  const toggleClient = (clientId: string) => {
    const newExpanded = new Set(expandedClients);
    if (newExpanded.has(clientId)) {
      newExpanded.delete(clientId);
    } else {
      newExpanded.add(clientId);
    }
    setExpandedClients(newExpanded);
  };

  const toggleProject = (projectId: string) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(projectId)) {
      newExpanded.delete(projectId);
    } else {
      newExpanded.add(projectId);
    }
    setExpandedProjects(newExpanded);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case "Review":
        return "review";
      case "Approval":
        return "approval";
      case "Input Required":
        return "input";
      default:
        return "";
    }
  };

  if (groups.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-state-title">No Tasks Found</div>
          <div className="empty-state-description">
            Try adjusting your filters or search criteria.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grouped-list">
      {groups.map((clientGroup) => (
        <div key={clientGroup.client_id} className="client-group">
          <div
            className="client-header"
            onClick={() => toggleClient(clientGroup.client_id)}
          >
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width="16"
              height="16"
              className={`expand-icon ${expandedClients.has(clientGroup.client_id) ? "expanded" : ""}`}
            />
            <div className="client-info">
              <span className="client-name">{clientGroup.client_name}</span>
              <span className="client-meta">
                {clientGroup.project_count} Projects • {clientGroup.task_count} Tasks
              </span>
            </div>
          </div>

          {expandedClients.has(clientGroup.client_id) && (
            <>
              {clientGroup.projects.map((projectGroup) => (
                <div key={projectGroup.project_id} className="project-group">
                  <div
                    className="project-header"
                    onClick={() => toggleProject(projectGroup.project_id)}
                  >
                    <img
                      src={`${BASE}/icons/svg-29.svg`}
                      alt=""
                      width="16"
                      height="16"
                      className={`expand-icon ${expandedProjects.has(projectGroup.project_id) ? "expanded" : ""}`}
                    />
                    <span className="project-name">
                      {projectGroup.project_name}
                    </span>
                    <span className="project-meta">
                      {projectGroup.task_count} tasks
                    </span>
                  </div>

                  {expandedProjects.has(projectGroup.project_id) && (
                    <div className="project-tasks">
                      <div className="task-table-header">
                        <span>Step</span>
                        <span>Status</span>
                        <span>Action</span>
                      </div>
                      {projectGroup.tasks.map((task) => (
                        <div key={task.id} className="task-row">
                          <span className="task-step">
                            {task.step_name} - {task.task_type}
                          </span>
                          <div className="task-status">
                            <span className={`status-dot ${getStatusClass(task.status)}`} />
                            <span className="status-text">{task.status}</span>
                          </div>
                          <div className="task-actions">
                            {task.completed ? (
                              <button className="action-btn completed" disabled>
                                <img
                                  src={`${BASE}/icons/svg-19.svg`}
                                  alt=""
                                  width="13"
                                  height="13"
                                />
                                Completed
                              </button>
                            ) : (
                              <button
                                className="action-btn"
                                onClick={() => onMarkCompleted(task.id)}
                              >
                                Mark Completed
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default WorklistGrouped;
