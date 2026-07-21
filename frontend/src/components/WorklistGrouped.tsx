import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { BASE, getClientsGrouped, getClientProjectsGrouped, getProjectTasks, updateTask } from "../api-client";
import type { ClientWithCounts, ProjectWithCounts, Task, TaskStatus } from "../types";

interface ExpandedState {
  [key: string]: boolean;
}

interface ProjectTasksState {
  [key: string]: Task[];
}

export default function WorklistGrouped() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientWithCounts[]>([]);
  const [projects, setProjects] = useState<{ [clientId: string]: ProjectWithCounts[] }>({});
  const [projectTasks, setProjectTasks] = useState<ProjectTasksState>({});
  const [expandedClients, setExpandedClients] = useState<ExpandedState>({});
  const [expandedProjects, setExpandedProjects] = useState<ExpandedState>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getClientsGrouped();
      setClients(data);
      // Expand all clients by default
      const expanded: ExpandedState = {};
      data.forEach((c) => {
        expanded[c.id] = true;
      });
      setExpandedClients(expanded);
    } catch (error) {
      console.error("Failed to load clients:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const loadProjectsForClient = async (clientId: string) => {
    if (projects[clientId]) return;
    try {
      const data = await getClientProjectsGrouped(clientId);
      setProjects((prev) => ({ ...prev, [clientId]: data }));
      // Expand all projects by default
      const expanded: ExpandedState = {};
      data.forEach((p) => {
        expanded[p.id] = true;
      });
      setExpandedProjects((prev) => ({ ...prev, ...expanded }));
      // Load tasks for each project
      data.forEach((project) => {
        loadTasksForProject(project.id);
      });
    } catch (error) {
      console.error("Failed to load projects:", error);
    }
  };

  const loadTasksForProject = async (projectId: string) => {
    if (projectTasks[projectId]) return;
    try {
      const data = await getProjectTasks(projectId);
      setProjectTasks((prev) => ({ ...prev, [projectId]: data }));
    } catch (error) {
      console.error("Failed to load tasks:", error);
    }
  };

  useEffect(() => {
    // Load projects for all expanded clients
    Object.keys(expandedClients).forEach((clientId) => {
      if (expandedClients[clientId]) {
        loadProjectsForClient(clientId);
      }
    });
  }, [expandedClients]);

  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => ({
      ...prev,
      [clientId]: !prev[clientId],
    }));
    if (!expandedClients[clientId]) {
      loadProjectsForClient(clientId);
    }
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: !prev[projectId],
    }));
  };

  const handleMarkCompleted = async (taskId: string, projectId: string) => {
    try {
      await updateTask(taskId, { status: "Completed" });
      // Reload tasks for this project
      const data = await getProjectTasks(projectId);
      setProjectTasks((prev) => ({ ...prev, [projectId]: data }));
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case "Review":
        return "review";
      case "Approval":
        return "approval";
      case "Input Required":
        return "input-required";
      case "Completed":
        return "completed";
      default:
        return "";
    }
  };

  const totalTasks = clients.reduce((sum, c) => sum + c.task_count, 0);

  // Filter clients based on search
  const filteredClients = search
    ? clients.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    : clients;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-container">
          <img
            src={`${BASE}/icons/svg.svg`}
            alt=""
            className="search-icon"
            width="16"
            height="16"
          />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Filter" width="18" height="18" />
        </button>

        <div className="view-toggle">
          <button
            className="view-toggle-btn"
            onClick={() => navigate("/worklist")}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="Table view" width="16" height="16" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-60.svg`} alt="Grouped view" width="16" height="16" />
          </button>
        </div>
      </div>

      {/* Grouped Content */}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="grouped-container">
          {filteredClients.map((client) => (
            <div key={client.id} className="client-section">
              <div
                className={`client-header ${expandedClients[client.id] ? "expanded" : ""}`}
                onClick={() => toggleClient(client.id)}
              >
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="16"
                  height="16"
                />
                <span className="client-name">{client.name}</span>
                <span className="client-meta">
                  {client.project_count} projects · {client.task_count} tasks
                </span>
              </div>

              {expandedClients[client.id] && projects[client.id] && (
                <div className="client-projects">
                  {projects[client.id].map((project) => (
                    <div key={project.id} className="project-section">
                      <div
                        className={`project-header ${expandedProjects[project.id] ? "expanded" : ""}`}
                        onClick={() => toggleProject(project.id)}
                      >
                        <img
                          src={`${BASE}/icons/svg-4.svg`}
                          alt=""
                          width="14"
                          height="14"
                        />
                        <span className="project-name">{project.name}</span>
                        <span className="project-meta">
                          {project.step_count} steps · {project.task_count} tasks
                        </span>
                      </div>

                      {expandedProjects[project.id] && projectTasks[project.id] && (
                        <>
                          <div className="task-table-header">
                            <span className="task-table-header-cell step">Step</span>
                            <span className="task-table-header-cell task">Task</span>
                            <span className="task-table-header-cell status">Status</span>
                            <span className="task-table-header-cell action" />
                          </div>

                          {projectTasks[project.id].map((task) => (
                            <div key={task.id} className="task-row">
                              <div className="task-cell step">{task.step_name}</div>
                              <div className="task-cell task">
                                <div className="status-badge">
                                  <span className={`status-dot ${getStatusClass(task.status)}`} />
                                  <span className="status-text">{task.name}</span>
                                </div>
                              </div>
                              <div className="task-cell status">
                                {task.status === "Completed" ? (
                                  <span className="btn btn-completed">Completed</span>
                                ) : (
                                  <button
                                    className="btn btn-outline"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMarkCompleted(task.id, project.id);
                                    }}
                                  >
                                    Mark as Completed
                                  </button>
                                )}
                              </div>
                              <div className="task-cell action" />
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer info */}
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {totalTasks} tasks across {clients.length} clients
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select className="pagination-select" defaultValue={10}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
