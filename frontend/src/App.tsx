import { useState, useEffect, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import WorklistTable from "./components/WorklistTable";
import Pagination from "./components/Pagination";
import FilterPanel from "./components/FilterPanel";
import {
  getTasks,
  getClients,
  getProjects,
  updateTask,
  BASE,
} from "./api-client";
import { Task, Client, Project, TaskFilters } from "./types";

function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  // Filters
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  // Applied filters (only applied when user clicks Apply)
  const [appliedFilters, setAppliedFilters] = useState<TaskFilters>({});

  // Sorting
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const filters: TaskFilters = {
        search: searchQuery || undefined,
        ...appliedFilters,
      };
      const response = await getTasks(filters, currentPage, perPage);
      setTasks(response.tasks);
      setTotalItems(response.total);
      setTotalPages(response.total_pages);
      setError(null);
    } catch (err) {
      setError("Failed to load tasks");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, perPage, searchQuery, appliedFilters]);

  const fetchClientsAndProjects = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        getClients(),
        getProjects(),
      ]);
      setClients(clientsRes.clients);
      setProjects(projectsRes.projects);
    } catch (err) {
      console.error("Failed to load clients/projects", err);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchClientsAndProjects();
  }, [fetchClientsAndProjects]);

  const handleMarkComplete = async (taskId: string) => {
    try {
      await updateTask(taskId, { status: "Completed" });
      fetchTasks();
    } catch (err) {
      console.error("Failed to update task", err);
    }
  };

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleClientToggle = (clientId: string) => {
    setSelectedClientIds((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleProjectToggle = (projectId: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  const handleStatusToggle = (status: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  };

  const handleClearAllFilters = () => {
    setSelectedClientIds([]);
    setSelectedProjectIds([]);
    setSelectedStatuses([]);
  };

  const handleApplyFilters = () => {
    setAppliedFilters({
      clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
      projectIds:
        selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
      statuses: selectedStatuses.length > 0 ? selectedStatuses : undefined,
    });
    setCurrentPage(1);
    setShowFilterPanel(false);
  };

  const handleCloseFilterPanel = () => {
    // Reset selections to applied filters
    setSelectedClientIds(appliedFilters.clientIds || []);
    setSelectedProjectIds(appliedFilters.projectIds || []);
    setSelectedStatuses(appliedFilters.statuses || []);
    setShowFilterPanel(false);
  };

  const hasActiveFilters =
    (appliedFilters.clientIds && appliedFilters.clientIds.length > 0) ||
    (appliedFilters.projectIds && appliedFilters.projectIds.length > 0) ||
    (appliedFilters.statuses && appliedFilters.statuses.length > 0);

  // Sort tasks locally (since backend doesn't support sorting)
  const sortedTasks = [...tasks].sort((a, b) => {
    if (!sortColumn) return 0;

    let aVal: string;
    let bVal: string;

    switch (sortColumn) {
      case "client":
        aVal = a.client_name;
        bVal = b.client_name;
        break;
      case "project":
        aVal = a.project_name;
        bVal = b.project_name;
        break;
      case "step":
        aVal = a.step;
        bVal = b.step;
        break;
      case "status":
        aVal = a.status;
        bVal = b.status;
        break;
      default:
        return 0;
    }

    const comparison = aVal.localeCompare(bVal);
    return sortDirection === "asc" ? comparison : -comparison;
  });

  return (
    <main className="main-content">
      <div className="main-container">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">
            Tasks assigned to you across all projects
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="search-filter-bar">
          <div className="search-input-container">
            <img
              src={`${BASE}/icons/svg.svg`}
              alt=""
              width="16"
              height="16"
              className="search-icon"
            />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>

          <button
            className={`filter-btn ${hasActiveFilters ? "active" : ""}`}
            onClick={() => setShowFilterPanel(true)}
          >
            <img
              src={`${BASE}/icons/svg-1.svg`}
              alt="Filter"
              width="18"
              height="18"
            />
          </button>

          <div className="view-toggle">
            <button className="view-toggle-btn active">
              <img
                src={`${BASE}/icons/svg-1.svg`}
                alt="List view"
                width="16"
                height="16"
              />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn">
              <img
                src={`${BASE}/icons/svg-2.svg`}
                alt="Grid view"
                width="16"
                height="16"
              />
            </button>
          </div>
        </div>

        {/* Data Table */}
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div className="empty-state">
            <p className="empty-state-text">{error}</p>
          </div>
        ) : sortedTasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found</p>
          </div>
        ) : (
          <>
            <WorklistTable
              tasks={sortedTasks}
              onMarkComplete={handleMarkComplete}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              onSort={handleSort}
            />

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              perPage={perPage}
              onPageChange={handlePageChange}
              onPerPageChange={handlePerPageChange}
            />
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="footer">
        <p className="footer-text">© 2026 Accenture. All rights reserved.</p>
      </footer>

      {/* Filter Panel Modal */}
      {showFilterPanel && (
        <FilterPanel
          clients={clients}
          projects={projects}
          selectedClientIds={selectedClientIds}
          selectedProjectIds={selectedProjectIds}
          selectedStatuses={selectedStatuses}
          onClientToggle={handleClientToggle}
          onProjectToggle={handleProjectToggle}
          onStatusToggle={handleStatusToggle}
          onClearAll={handleClearAllFilters}
          onApply={handleApplyFilters}
          onClose={handleCloseFilterPanel}
        />
      )}
    </main>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="main-content">
      <div className="main-container">
        <div className="page-header">
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">This page is under construction</p>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <Routes>
        <Route path="/" element={<WorklistPage />} />
        <Route
          path="/dashboard"
          element={<PlaceholderPage title="Dashboard" />}
        />
        <Route
          path="/marketplace"
          element={<PlaceholderPage title="Marketplace" />}
        />
        <Route
          path="/projects"
          element={<PlaceholderPage title="Projects" />}
        />
        <Route
          path="/favorites"
          element={<PlaceholderPage title="Favorites" />}
        />
      </Routes>

      {/* AI Chat Button */}
      <button className="ai-chat-btn">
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
