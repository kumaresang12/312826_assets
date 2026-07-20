import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { 
  getClientsWithStats, 
  getClientProjectsWithStats, 
  getProjectTasks, 
  updateTask,
  getClients,
  getProjects,
  BASE 
} from "../api-client";
import type { 
  ClientWithStats, 
  ProjectWithStats, 
  Task, 
  Client,
  Project,
  TaskFilters,
  TaskStatus 
} from "../types";
import FilterModal from "./FilterModal";

interface ExpandedState {
  [clientId: string]: {
    expanded: boolean;
    projects: {
      [projectId: string]: {
        expanded: boolean;
        tasks: Task[];
        loaded: boolean;
      };
    };
    projectsWithStats: ProjectWithStats[];
    loaded: boolean;
  };
}

function WorklistGrouped() {
  const navigate = useNavigate();
  const [clientsWithStats, setClientsWithStats] = useState<ClientWithStats[]>([]);
  const [expandedState, setExpandedState] = useState<ExpandedState>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>({});
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getClientsWithStats();
      setClientsWithStats(data);
      
      // Initialize expanded state
      const newState: ExpandedState = {};
      data.forEach(client => {
        newState[client.id] = {
          expanded: true, // Start expanded
          projects: {},
          projectsWithStats: [],
          loaded: false,
        };
      });
      setExpandedState(newState);
      
      // Load projects for all clients
      await Promise.all(data.map(async (client) => {
        const projectsData = await getClientProjectsWithStats(client.id);
        setExpandedState(prev => ({
          ...prev,
          [client.id]: {
            ...prev[client.id],
            projectsWithStats: projectsData,
            loaded: true,
            projects: projectsData.reduce((acc, p) => {
              acc[p.id] = { expanded: true, tasks: [], loaded: false };
              return acc;
            }, {} as ExpandedState[string]["projects"]),
          },
        }));
        
        // Load tasks for all projects
        await Promise.all(projectsData.map(async (project) => {
          const tasks = await getProjectTasks(project.id);
          setExpandedState(prev => ({
            ...prev,
            [client.id]: {
              ...prev[client.id],
              projects: {
                ...prev[client.id].projects,
                [project.id]: {
                  ...prev[client.id].projects[project.id],
                  tasks,
                  loaded: true,
                },
              },
            },
          }));
        }));
      }));
    } catch (err) {
      setError("Failed to load data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const loadFiltersData = async () => {
      try {
        const [clientsData, projectsData] = await Promise.all([
          getClients(),
          getProjects(),
        ]);
        setClients(clientsData);
        setProjects(projectsData);
      } catch (err) {
        console.error("Failed to load filter data:", err);
      }
    };
    loadFiltersData();
  }, []);

  const toggleClient = (clientId: string) => {
    setExpandedState(prev => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        expanded: !prev[clientId].expanded,
      },
    }));
  };

  const toggleProject = (clientId: string, projectId: string) => {
    setExpandedState(prev => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        projects: {
          ...prev[clientId].projects,
          [projectId]: {
            ...prev[clientId].projects[projectId],
            expanded: !prev[clientId].projects[projectId].expanded,
          },
        },
      },
    }));
  };

  const handleMarkCompleted = async (task: Task, clientId: string, projectId: string) => {
    try {
      await updateTask(task.id, { status: "Completed" });
      // Refresh tasks for this project
      const tasks = await getProjectTasks(projectId);
      setExpandedState(prev => ({
        ...prev,
        [clientId]: {
          ...prev[clientId],
          projects: {
            ...prev[clientId].projects,
            [projectId]: {
              ...prev[clientId].projects[projectId],
              tasks,
            },
          },
        },
      }));
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleApplyFilters = (newFilters: TaskFilters) => {
    setFilters(newFilters);
    setShowFilterModal(false);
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

  // Filter clients/projects/tasks based on search and filters
  const filteredClients = clientsWithStats.filter(client => {
    if (filters.client_id && client.id !== filters.client_id) return false;
    if (search) {
      const searchLower = search.toLowerCase();
      if (client.name.toLowerCase().includes(searchLower)) return true;
      // Check if any project or task matches
      const clientState = expandedState[client.id];
      if (clientState?.projectsWithStats) {
        return clientState.projectsWithStats.some(p => {
          if (p.name.toLowerCase().includes(searchLower)) return true;
          const projectState = clientState.projects[p.id];
          if (projectState?.tasks) {
            return projectState.tasks.some(t => 
              t.step.toLowerCase().includes(searchLower) ||
              t.task.toLowerCase().includes(searchLower)
            );
          }
          return false;
        });
      }
    }
    return true;
  });

  const totalTasks = clientsWithStats.reduce((sum, c) => sum + c.task_count, 0);
  const totalClients = filteredClients.length;
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="main-container">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      {/* Controls Row */}
      <div className="controls-row">
        <div className="search-container">
          <img 
            src={`${BASE}/icons/svg.svg`} 
            alt="Search" 
            className="search-icon"
            width="16"
            height="16"
          />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button 
          className={`filter-btn ${activeFilterCount > 0 ? "active" : ""}`}
          onClick={() => setShowFilterModal(true)}
        >
          <img 
            src={`${BASE}/icons/svg-3.svg`} 
            alt="Filter" 
            width="18" 
            height="18"
          />
        </button>
        <div className="view-toggle">
          <button 
            className="view-toggle-btn"
            onClick={() => navigate("/worklist")}
            title="Table View"
          >
            <img 
              src={`${BASE}/icons/svg-1.svg`} 
              alt="Table" 
              width="16" 
              height="16"
            />
          </button>
          <button 
            className="view-toggle-btn active"
            onClick={() => navigate("/worklist/grouped")}
            title="Grouped View"
          >
            <img 
              src={`${BASE}/icons/svg-2.svg`} 
              alt="Grouped" 
              width="16" 
              height="16"
            />
          </button>
        </div>
      </div>

      {/* Grouped View */}
      {loading ? (
        <div className="loading">Loading tasks...</div>
      ) : error ? (
        <div className="empty-state">{error}</div>
      ) : filteredClients.length > 0 ? (
        <>
          <div className="grouped-container">
            {filteredClients.map((client) => {
              const clientState = expandedState[client.id];
              if (!clientState) return null;

              return (
                <div key={client.id} className="client-group">
                  <div 
                    className={`client-header ${clientState.expanded ? "expanded" : ""}`}
                    onClick={() => toggleClient(client.id)}
                  >
                    <img 
                      src={`${BASE}/icons/svg-51.svg`} 
                      alt="Expand" 
                      width="16" 
                      height="16"
                    />
                    <span className="client-name">{client.name}</span>
                    <span className="client-stats">
                      {client.project_count} project{client.project_count !== 1 ? "s" : ""} · {client.task_count} task{client.task_count !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {clientState.expanded && clientState.projectsWithStats.map((project) => {
                    const projectState = clientState.projects[project.id];
                    if (!projectState) return null;

                    // Filter projects if needed
                    if (filters.project_id && project.id !== filters.project_id) return null;

                    // Filter tasks based on status
                    const filteredTasks = projectState.tasks.filter(task => {
                      if (filters.status && task.status !== filters.status) return false;
                      return true;
                    });

                    if (filters.status && filteredTasks.length === 0) return null;

                    return (
                      <div key={project.id} className="project-group">
                        <div 
                          className={`project-header ${projectState.expanded ? "expanded" : ""}`}
                          onClick={() => toggleProject(client.id, project.id)}
                        >
                          <img 
                            src={`${BASE}/icons/svg-52.svg`} 
                            alt="Expand" 
                            width="14" 
                            height="14"
                          />
                          <span className="project-name">{project.name}</span>
                          <span className="project-stats">
                            {project.step_count} step{project.step_count !== 1 ? "s" : ""} · {filteredTasks.length} task{filteredTasks.length !== 1 ? "s" : ""}
                          </span>
                        </div>

                        {projectState.expanded && (
                          <div className="project-tasks">
                            <div className="project-tasks-header">
                              <div className="project-tasks-header-cell step">Step</div>
                              <div className="project-tasks-header-cell task">Task</div>
                              <div className="project-tasks-header-cell status">Status</div>
                            </div>
                            {filteredTasks.map((task) => (
                              <div key={task.id} className="project-task-row">
                                <div className="project-task-cell step">{task.step}</div>
                                <div className="project-task-cell task">
                                  <div className="status-badge">
                                    <span className={`status-dot ${getStatusClass(task.status)}`} />
                                    <span className="status-text">{task.status}</span>
                                  </div>
                                </div>
                                <div className="project-task-cell status">
                                  {task.status === "Completed" ? (
                                    <button className="action-btn completed">
                                      <span>Completed</span>
                                      <img 
                                        src={`${BASE}/icons/svg-8.svg`} 
                                        alt="Check" 
                                        width="13" 
                                        height="13"
                                      />
                                    </button>
                                  ) : (
                                    <button 
                                      className="action-btn mark-complete"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkCompleted(task, client.id, project.id);
                                      }}
                                    >
                                      Mark as Completed
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="pagination">
            <div className="pagination-info">
              <span className="pagination-text">
                {totalTasks} tasks across {totalClients} clients
              </span>
              <div className="pagination-per-page">
                <span className="pagination-text">Clients per page</span>
                <select className="pagination-select" defaultValue="10">
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No tasks found</div>
      )}

      {/* Filter Modal */}
      {showFilterModal && (
        <FilterModal
          clients={clients}
          projects={projects}
          currentFilters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilterModal(false)}
        />
      )}
    </div>
  );
}

export default WorklistGrouped;
