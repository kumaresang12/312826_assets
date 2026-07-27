/**
 * Worklist page with hierarchical and table views.
 */

import { useState, useEffect, useCallback } from "react";
import type {
  WorklistResponse,
  FlatWorklistResponse,
  ClientResponse,
  ProjectResponse,
  TaskResponse,
  FlatTaskRow,
  TaskStatus,
} from "../types";
import { getWorklist, getFlatWorklist, updateTaskStatus, BASE } from "../api-client";
import FilterPanel from "./FilterPanel";
import Pagination from "./Pagination";

type ViewMode = "hierarchical" | "table";

// Status display mapping
const STATUS_DISPLAY: Record<TaskStatus, { label: string; className: string }> = {
  REVIEW: { label: "Review", className: "review" },
  COMPLETED: { label: "Completed", className: "completed" },
  INPUT_REQUIRED: { label: "Input Required", className: "input-required" },
  APPROVAL: { label: "Approval", className: "approval" },
};

export default function WorklistPage() {
  // State
  const [viewMode, setViewMode] = useState<ViewMode>("hierarchical");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Hierarchical view data
  const [hierarchicalData, setHierarchicalData] = useState<WorklistResponse | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  // Table view data
  const [tableData, setTableData] = useState<FlatWorklistResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedClientIds, selectedProjectIds, selectedStatuses, viewMode]);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (viewMode === "hierarchical") {
        const response = await getWorklist({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
        });
        setHierarchicalData(response);
        
        // Expand all clients by default
        const newExpanded = new Set<string>();
        response.data.clients.forEach((client) => {
          newExpanded.add(client.id);
          client.projects.forEach((project) => {
            setExpandedProjects((prev) => new Set([...prev, project.id]));
          });
        });
        setExpandedClients(newExpanded);
      } else {
        const response = await getFlatWorklist({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
          projectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
          statuses: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        });
        setTableData(response);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load worklist");
    } finally {
      setLoading(false);
    }
  }, [viewMode, page, pageSize, debouncedSearch, selectedClientIds, selectedProjectIds, selectedStatuses]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Toggle client expansion
  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  // Toggle project expansion
  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  // Handle task completion
  const handleMarkCompleted = async (taskId: string) => {
    try {
      await updateTaskStatus(taskId, { status: "COMPLETED" });
      fetchData();
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  // Handle filter apply
  const handleFilterApply = (
    clientIds: string[],
    projectIds: string[],
    statuses: TaskStatus[]
  ) => {
    setSelectedClientIds(clientIds);
    setSelectedProjectIds(projectIds);
    setSelectedStatuses(statuses);
  };

  // Render task action button
  const renderTaskAction = (task: TaskResponse | FlatTaskRow) => {
    if (task.status === "COMPLETED") {
      return (
        <button className="task-action-btn completed">
          <span>Completed</span>
        </button>
      );
    }
    return (
      <button
        className="task-action-btn"
        onClick={() => handleMarkCompleted(task.id)}
      >
        Mark as Completed
      </button>
    );
  };

  // Render hierarchical view
  const renderHierarchicalView = () => {
    if (!hierarchicalData) return null;

    return (
      <div className="worklist-card">
        {hierarchicalData.data.clients.map((client: ClientResponse) => (
          <div key={client.id} className="client-section">
            {/* Client Header */}
            <div className="client-row" onClick={() => toggleClient(client.id)}>
              <img
                src={`${BASE}/icons/svg-3.svg`}
                alt="Expand"
                width="16"
                height="16"
                className={`client-chevron ${expandedClients.has(client.id) ? "expanded" : ""}`}
              />
              <span className="client-name">{client.name}</span>
              <span className="client-meta">
                {client.projectCount} project{client.projectCount !== 1 ? "s" : ""} · {client.taskCount} task{client.taskCount !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Projects */}
            {expandedClients.has(client.id) &&
              client.projects.map((project: ProjectResponse) => (
                <div key={project.id} className="project-section">
                  {/* Project Header */}
                  <div className="project-row" onClick={() => toggleProject(project.id)}>
                    <img
                      src={`${BASE}/icons/svg-4.svg`}
                      alt="Expand"
                      width="14"
                      height="14"
                      className={`project-chevron ${expandedProjects.has(project.id) ? "expanded" : ""}`}
                    />
                    <span className="project-name">{project.name}</span>
                    <span className="project-meta">
                      {project.stepCount} step{project.stepCount !== 1 ? "s" : ""} · {project.taskCount} task{project.taskCount !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {/* Tasks Table */}
                  {expandedProjects.has(project.id) && (
                    <>
                      <div className="task-table-header">
                        <div className="task-table-header-cell">Step</div>
                        <div className="task-table-header-cell">Task</div>
                        <div className="task-table-header-cell">Status</div>
                        <div />
                      </div>
                      {project.tasks.map((task: TaskResponse) => (
                        <div key={task.id} className="task-row">
                          <span className="task-step-name">{task.stepName}</span>
                          <div className="task-status">
                            <span className={`task-status-dot ${STATUS_DISPLAY[task.status].className}`} />
                            <span className="task-status-text">{task.taskName}</span>
                          </div>
                          {renderTaskAction(task)}
                          <button className="task-more-btn">
                            <img src={`${BASE}/icons/svg-56.svg`} alt="More" width="16" height="16" />
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    );
  };

  // Render table view
  const renderTableView = () => {
    if (!tableData) return null;

    return (
      <div className="worklist-card">
        {/* Table Header */}
        <div className="table-header">
          <div className="table-header-cell">
            <span>Client</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" width="12" height="12" />
          </div>
          <div className="table-header-cell">
            <span>Project</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" width="12" height="12" />
          </div>
          <div className="table-header-cell">
            <span>Step</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" width="12" height="12" />
          </div>
          <div className="table-header-cell">
            <span>Task</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" width="12" height="12" />
          </div>
          <div className="table-header-cell">Status</div>
          <div />
        </div>

        {/* Table Rows */}
        {tableData.data.tasks.map((task: FlatTaskRow) => (
          <div key={task.id} className="table-row">
            <span className="table-cell-client">{task.clientName}</span>
            <span className="table-cell-text">{task.projectName}</span>
            <span className="table-cell-text">{task.stepName}</span>
            <div className="task-status">
              <span className={`task-status-dot ${STATUS_DISPLAY[task.status].className}`} />
              <span className="task-status-text">{task.taskName}</span>
            </div>
            {renderTaskAction(task)}
            <button className="task-more-btn">
              <img src={`${BASE}/icons/svg-56.svg`} alt="More" width="16" height="16" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  const totalTasks = viewMode === "hierarchical"
    ? hierarchicalData?.data.totalTasks ?? 0
    : tableData?.data.totalTasks ?? 0;
  const totalClients = viewMode === "hierarchical"
    ? hierarchicalData?.data.totalClients ?? 0
    : tableData?.data.totalClients ?? 0;
  const pagination = viewMode === "hierarchical"
    ? hierarchicalData?.pagination
    : tableData?.pagination;

  const hasActiveFilters =
    selectedClientIds.length > 0 ||
    selectedProjectIds.length > 0 ||
    selectedStatuses.length > 0;

  return (
    <div className="page-content">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      {/* Search and Filter Bar */}
      <div className="search-bar-container">
        <div className="search-bar">
          <img
            src={`${BASE}/icons/svg.svg`}
            alt="Search"
            width="16"
            height="16"
            className="search-icon"
          />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          className={`filter-btn ${hasActiveFilters || isFilterOpen ? "active" : ""}`}
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          aria-label="Filter"
        >
          <img
            src={`${BASE}/icons/svg-58.svg`}
            alt="Filter"
            width="18"
            height="18"
            style={{ filter: hasActiveFilters ? "brightness(0.2)" : "none" }}
          />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === "hierarchical" ? "active" : ""}`}
            onClick={() => setViewMode("hierarchical")}
            aria-label="Hierarchical view"
          >
            <img
              src={`${BASE}/icons/svg-1.svg`}
              alt="Hierarchical"
              width="16"
              height="16"
            />
          </button>
          <button
            className={`view-toggle-btn ${viewMode === "table" ? "active" : ""}`}
            onClick={() => setViewMode("table")}
            aria-label="Table view"
          >
            <img
              src={`${BASE}/icons/svg-2.svg`}
              alt="Table"
              width="16"
              height="16"
            />
          </button>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      ) : error ? (
        <div className="empty-state">
          <p className="empty-state-text">{error}</p>
        </div>
      ) : totalTasks === 0 ? (
        <div className="empty-state">
          <p className="empty-state-text">
            {debouncedSearch || hasActiveFilters
              ? "No results found for your search or filters"
              : "No tasks assigned"}
          </p>
        </div>
      ) : (
        <>
          {viewMode === "hierarchical" ? renderHierarchicalView() : renderTableView()}

          {/* Summary and Pagination */}
          {pagination && (
            viewMode === "hierarchical" ? (
              <div className="pagination-container">
                <div className="pagination-info">
                  <span className="pagination-text">
                    {totalTasks} task{totalTasks !== 1 ? "s" : ""} across {totalClients} client{totalClients !== 1 ? "s" : ""}
                  </span>
                  <div className="pagination-select-container">
                    <span className="pagination-text">Clients per page</span>
                    <select
                      className="pagination-select"
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <Pagination
                currentPage={page}
                totalPages={pagination.totalPages}
                totalResults={pagination.totalResults}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            )
          )}
        </>
      )}

      {/* Filter Panel */}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        selectedClientIds={selectedClientIds}
        selectedProjectIds={selectedProjectIds}
        selectedStatuses={selectedStatuses}
        onApply={handleFilterApply}
      />

      {/* Footer */}
      <footer className="footer">
        <p className="footer-text">© 2026 Accenture. All rights reserved.</p>
      </footer>

      {/* AI Chat FAB */}
      <button className="ai-chat-fab" aria-label="AI Chat">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="AI Chat"
          width="28"
          height="28"
        />
      </button>
    </div>
  );
}
