import { useEffect, useState } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  ThumbsUp,
  Filter,
} from "lucide-react";
import { getWorklist, getClients, getProjects, updateTaskStatus } from "../api-client";
import type { Task, Client, Project, TaskStatus } from "../types";

export default function Worklist() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [searchQuery, selectedClient, selectedProject, page]);

  const fetchFilters = async () => {
    try {
      const [clientsData, projectsData] = await Promise.all([
        getClients(),
        getProjects(),
      ]);
      setClients(clientsData);
      setProjects(projectsData);
    } catch (error) {
      console.error("Failed to fetch filters:", error);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await getWorklist({
        search: searchQuery || undefined,
        clientId: selectedClient || undefined,
        projectId: selectedProject || undefined,
        page,
        perPage,
      });
      setTasks(data.tasks);
      setTotal(data.total);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await updateTaskStatus(taskId, { status: newStatus });
      fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const getStatusBadgeClass = (status: TaskStatus) => {
    switch (status) {
      case "Review":
        return "badge-review";
      case "Completed":
        return "badge-completed";
      case "Input Required":
        return "badge-input-required";
      case "Approval":
        return "badge-approval";
      case "Implementation Review":
        return "badge-implementation-review";
      case "Performance Testing":
        return "badge-performance-testing";
      case "Security Patching":
        return "badge-security-patching";
      default:
        return "badge-review";
    }
  };

  const getActionButton = (task: Task) => {
    switch (task.status) {
      case "Review":
      case "Implementation Review":
      case "Performance Testing":
      case "Security Patching":
      case "Input Required":
        return (
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleStatusUpdate(task.id, "Completed")}
          >
            <CheckCircle size={14} />
            Mark as Completed
          </button>
        );
      case "Approval":
        return (
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleStatusUpdate(task.id, "Completed")}
          >
            <ThumbsUp size={14} />
            Approve
          </button>
        );
      case "Completed":
        return (
          <span className="text-sm text-muted flex items-center gap-1">
            <CheckCircle size={14} style={{ color: "var(--color-success-500)" }} />
            Done
          </span>
        );
      default:
        return null;
    }
  };

  const totalPages = Math.ceil(total / perPage);
  const startItem = (page - 1) * perPage + 1;
  const endItem = Math.min(page * perPage, total);

  const filteredProjects = selectedClient
    ? projects.filter((p) => p.client_id === selectedClient)
    : projects;

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">
            Tasks assigned to you across all projects
          </p>
        </div>
      </header>

      <div className="page-content">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Filter size={16} />
              <span className="card-title">Filters</span>
            </div>
          </div>
          <div className="card-body">
            <div className="worklist-filters">
              <div className="search-input-wrapper" style={{ flex: 1, minWidth: 250 }}>
                <Search className="search-icon" size={16} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search clients, projects, or steps..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <select
                className="form-input form-select"
                value={selectedClient}
                onChange={(e) => {
                  setSelectedClient(e.target.value);
                  setSelectedProject("");
                  setPage(1);
                }}
                style={{ minWidth: 180 }}
              >
                <option value="">All Clients</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>

              <select
                className="form-input form-select"
                value={selectedProject}
                onChange={(e) => {
                  setSelectedProject(e.target.value);
                  setPage(1);
                }}
                style={{ minWidth: 180 }}
              >
                <option value="">All Projects</option>
                {filteredProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: "var(--space-4)" }}>
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div className="loading">
                <div className="loading-spinner"></div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No tasks found</div>
                <p className="empty-state-text">
                  Try adjusting your filters or search query.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Project</th>
                      <th>Step</th>
                      <th>Task</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task) => (
                      <tr key={task.id}>
                        <td className="font-medium">{task.client_name}</td>
                        <td>{task.project_name}</td>
                        <td>
                          <span className="task-step">{task.step_name}</span>
                        </td>
                        <td>{task.task_name}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(task.status)}`}>
                            {task.status}
                          </span>
                        </td>
                        <td>{getActionButton(task)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {total > 0 && (
            <div className="card-footer">
              <div className="pagination">
                <div className="pagination-info">
                  Showing {startItem}–{endItem} of {total} results
                </div>
                <div className="pagination-controls">
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                  <span
                    style={{
                      padding: "var(--space-2) var(--space-4)",
                      fontSize: "var(--font-size-sm)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Page {page} of {totalPages}
                  </span>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
