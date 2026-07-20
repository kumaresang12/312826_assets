import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getTasks, updateTask, getClients, getProjects, BASE } from "../api-client";
import type { Task, TasksResponse, Client, Project, TaskFilters, TaskStatus } from "../types";
import FilterModal from "./FilterModal";

function WorklistTable() {
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState<TasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>({});
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const isGroupedView = location.pathname.includes("/grouped");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getTasks({
        ...filters,
        search: search || undefined,
        page,
        per_page: perPage,
      });
      setData(response);
    } catch (err) {
      setError("Failed to load tasks");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, search, page, perPage]);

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

  const handleMarkCompleted = async (task: Task) => {
    try {
      await updateTask(task.id, { status: "Completed" });
      fetchData();
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPerPage(Number(e.target.value));
    setPage(1);
  };

  const handleApplyFilters = (newFilters: TaskFilters) => {
    setFilters(newFilters);
    setPage(1);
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

  const totalPages = data ? Math.ceil(data.total / perPage) : 0;
  const startItem = data ? (page - 1) * perPage + 1 : 0;
  const endItem = data ? Math.min(page * perPage, data.total) : 0;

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
            className={`view-toggle-btn ${!isGroupedView ? "active" : ""}`}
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
            className={`view-toggle-btn ${isGroupedView ? "active" : ""}`}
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

      {/* Table */}
      {loading ? (
        <div className="loading">Loading tasks...</div>
      ) : error ? (
        <div className="empty-state">{error}</div>
      ) : data && data.tasks.length > 0 ? (
        <>
          <div className="worklist-table">
            <div className="table-header">
              <div className="table-header-cell client">
                <span>Client</span>
                <img 
                  src={`${BASE}/icons/svg-3.svg`} 
                  alt="Sort" 
                  width="12" 
                  height="12"
                />
              </div>
              <div className="table-header-cell project">
                <span>Project</span>
                <img 
                  src={`${BASE}/icons/svg-3.svg`} 
                  alt="Sort" 
                  width="12" 
                  height="12"
                />
              </div>
              <div className="table-header-cell step">
                <span>Step</span>
                <img 
                  src={`${BASE}/icons/svg-3.svg`} 
                  alt="Sort" 
                  width="12" 
                  height="12"
                />
              </div>
              <div className="table-header-cell task">
                <span>Task</span>
                <img 
                  src={`${BASE}/icons/svg-3.svg`} 
                  alt="Sort" 
                  width="12" 
                  height="12"
                />
              </div>
              <div className="table-header-cell status">
                <span>Status</span>
              </div>
            </div>
            {data.tasks.map((task) => (
              <div key={task.id} className="table-row">
                <div className="table-cell client">{task.client_name}</div>
                <div className="table-cell project">{task.project_name}</div>
                <div className="table-cell step">{task.step}</div>
                <div className="table-cell task">
                  <div className="status-badge">
                    <span className={`status-dot ${getStatusClass(task.status)}`} />
                    <span className="status-text">{task.status}</span>
                  </div>
                </div>
                <div className="table-cell status">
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
                      onClick={() => handleMarkCompleted(task)}
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="pagination">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {startItem}–{endItem} of {data.total} results
              </span>
              <div className="pagination-per-page">
                <span className="pagination-text">Results per page</span>
                <select 
                  className="pagination-select"
                  value={perPage}
                  onChange={handlePerPageChange}
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button 
                className="pagination-btn"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <img 
                  src={`${BASE}/icons/svg-19.svg`} 
                  alt="Previous" 
                  width="16" 
                  height="16"
                />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  className={`pagination-btn ${pageNum === page ? "active" : ""}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
              <button 
                className="pagination-btn"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                <img 
                  src={`${BASE}/icons/svg-20.svg`} 
                  alt="Next" 
                  width="16" 
                  height="16"
                />
              </button>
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

export default WorklistTable;
