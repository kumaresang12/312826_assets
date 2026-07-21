import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BASE, getTasks, getClients, updateTask } from "../api-client";
import type { Task, Client, TaskStatus, TasksResponse } from "../types";
import FilterPanel from "./FilterPanel";

export default function WorklistTable() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, clientsRes] = await Promise.all([
        getTasks({
          search: search || undefined,
          clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
          statuses: selectedStatuses.length > 0 ? selectedStatuses : undefined,
          page,
          perPage,
        }),
        getClients(),
      ]);
      setTasks((tasksRes as TasksResponse).tasks);
      setTotal((tasksRes as TasksResponse).total);
      setClients(clientsRes);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }, [search, selectedClientIds, selectedStatuses, page, perPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleMarkCompleted = async (taskId: string) => {
    try {
      await updateTask(taskId, { status: "Completed" });
      loadData();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const handleApplyFilters = (clientIds: string[], statuses: TaskStatus[]) => {
    setSelectedClientIds(clientIds);
    setSelectedStatuses(statuses);
    setPage(1);
    setShowFilter(false);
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

  const totalPages = Math.ceil(total / perPage);
  const startResult = (page - 1) * perPage + 1;
  const endResult = Math.min(page * perPage, total);

  const filterCount = selectedClientIds.length + selectedStatuses.length;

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
            onChange={handleSearch}
          />
        </div>

        <button
          className={`filter-btn ${showFilter || filterCount > 0 ? "active" : ""}`}
          onClick={() => setShowFilter(!showFilter)}
        >
          <img src={`${BASE}/icons/svg-58.svg`} alt="Filter" width="18" height="18" />
        </button>

        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-59.svg`} alt="Table view" width="16" height="16" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn"
            onClick={() => navigate("/worklist/grouped")}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="Grouped view" width="16" height="16" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <div className="table-header">
          <div className="table-header-cell client">
            Client
            <img src={`${BASE}/icons/svg-61.svg`} alt="" width="12" height="12" />
          </div>
          <div className="table-header-cell project">
            Project
            <img src={`${BASE}/icons/svg-61.svg`} alt="" width="12" height="12" />
          </div>
          <div className="table-header-cell step">
            Step
            <img src={`${BASE}/icons/svg-61.svg`} alt="" width="12" height="12" />
          </div>
          <div className="table-header-cell task">
            Task
            <img src={`${BASE}/icons/svg-61.svg`} alt="" width="12" height="12" />
          </div>
          <div className="table-header-cell status">Status</div>
          <div className="table-header-cell action" />
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No tasks found</p>
            <p className="empty-state-text">Try adjusting your search or filters</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="table-row">
              <div className="table-cell client">{task.client_name}</div>
              <div className="table-cell project">{task.project_name}</div>
              <div className="table-cell step">{task.step_name}</div>
              <div className="table-cell task">
                <div className="status-badge">
                  <span className={`status-dot ${getStatusClass(task.status)}`} />
                  <span className="status-text">{task.name}</span>
                </div>
              </div>
              <div className="table-cell status">
                {task.status === "Completed" ? (
                  <span className="btn btn-completed">Completed</span>
                ) : (
                  <button
                    className="btn btn-outline"
                    onClick={() => handleMarkCompleted(task.id)}
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
              <div className="table-cell action" />
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startResult}–{endResult} of {total} results
            </span>
            <div className="pagination-per-page">
              <span className="pagination-text">Results per page</span>
              <select
                className="pagination-select"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="pagination-controls">
            <button
              className="pagination-btn"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" width="16" height="16" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                className={`pagination-btn ${p === page ? "active" : ""}`}
                onClick={() => setPage(p)}
              >
                <span className="pagination-btn-text">{p}</span>
              </button>
            ))}

            <button
              className="pagination-btn"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="Next" width="16" height="16" />
            </button>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      {showFilter && (
        <FilterPanel
          clients={clients}
          selectedClientIds={selectedClientIds}
          selectedStatuses={selectedStatuses}
          onApply={handleApplyFilters}
          onClose={() => setShowFilter(false)}
        />
      )}
    </div>
  );
}
