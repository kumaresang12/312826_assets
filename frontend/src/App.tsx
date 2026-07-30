import { useState, useEffect, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import WorklistGrouped from "./components/WorklistGrouped";
import WorklistTable from "./components/WorklistTable";
import FilterPanel from "./components/FilterPanel";
import Pagination from "./components/Pagination";
import {
  BASE,
  getUserProfile,
  getWorklist,
  getFlatWorklist,
  getFilterOptions,
  updateTaskStatus,
} from "./api-client";
import type {
  UserProfile,
  WorklistResponse,
  FlatWorklistResponse,
  FilterOptionsResponse,
  TaskStatus,
  FilterState,
} from "./types";

type ViewMode = "grouped" | "flat";

function WorklistPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grouped");
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [flatWorklist, setFlatWorklist] = useState<FlatWorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    statuses: [],
    search: "",
  });

  // Pending filter state (before Apply)
  const [pendingFilters, setPendingFilters] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    statuses: [],
    search: "",
  });

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Search debounce
  const [searchInput, setSearchInput] = useState("");

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [userProfile, options] = await Promise.all([
          getUserProfile(),
          getFilterOptions(),
        ]);
        setUser(userProfile);
        setFilterOptions(options);
      } catch (error) {
        console.error("Failed to load initial data:", error);
      }
    };
    loadData();
  }, []);

  // Load worklist based on view mode and filters
  const loadWorklist = useCallback(async () => {
    setLoading(true);
    try {
      if (viewMode === "grouped") {
        const data = await getWorklist(filters, page, pageSize);
        setWorklist(data);
      } else {
        const data = await getFlatWorklist(filters, page, pageSize);
        setFlatWorklist(data);
      }
    } catch (error) {
      console.error("Failed to load worklist:", error);
    } finally {
      setLoading(false);
    }
  }, [viewMode, filters, page, pageSize]);

  useEffect(() => {
    loadWorklist();
  }, [loadWorklist]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Handle mark complete
  const handleMarkComplete = async (taskId: string) => {
    setUpdatingTaskId(taskId);
    try {
      await updateTaskStatus(taskId, { status: "COMPLETED" });
      // Reload worklist to reflect changes
      await loadWorklist();
    } catch (error) {
      console.error("Failed to update task:", error);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Filter handlers
  const handleClientChange = (clientId: string) => {
    setPendingFilters((prev) => {
      const newClientIds = prev.clientIds.includes(clientId)
        ? prev.clientIds.filter((id) => id !== clientId)
        : [...prev.clientIds, clientId];
      return { ...prev, clientIds: newClientIds };
    });
  };

  const handleProjectChange = (projectId: string) => {
    setPendingFilters((prev) => {
      const newProjectIds = prev.projectIds.includes(projectId)
        ? prev.projectIds.filter((id) => id !== projectId)
        : [...prev.projectIds, projectId];
      return { ...prev, projectIds: newProjectIds };
    });
  };

  const handleStatusChange = (status: TaskStatus) => {
    setPendingFilters((prev) => {
      const newStatuses = prev.statuses.includes(status)
        ? prev.statuses.filter((s) => s !== status)
        : [...prev.statuses, status];
      return { ...prev, statuses: newStatuses };
    });
  };

  const handleClearAll = () => {
    setPendingFilters({
      clientIds: [],
      projectIds: [],
      statuses: [],
      search: filters.search,
    });
  };

  const handleApplyFilters = () => {
    setFilters({ ...pendingFilters, search: filters.search });
    setPage(1);
    setShowFilters(false);
  };

  const handleOpenFilters = () => {
    setPendingFilters({ ...filters });
    setShowFilters(true);
  };

  // Calculate totals
  const totalTasks = viewMode === "grouped" ? worklist?.totalTasks ?? 0 : flatWorklist?.totalTasks ?? 0;
  const totalClients = viewMode === "grouped" ? worklist?.totalClients ?? 0 : flatWorklist?.totalClients ?? 0;
  const pagination = viewMode === "grouped" ? worklist?.pagination : flatWorklist?.pagination;

  return (
    <div className="app-layout">
      <Header />
      <Sidebar user={user} />
      <main className="app-main">
        <div className="main-content">
          {/* Page Header */}
          <div className="page-header">
            <h1 className="page-title">My Worklist</h1>
            <p className="page-subtitle">
              Tasks assigned to you across all projects
            </p>
          </div>

          {/* Toolbar */}
          <div className="toolbar">
            <div className="search-input">
              <img
                src={`${BASE}/icons/svg.svg`}
                alt="Search"
                className="search-input-icon"
                width="16"
                height="16"
              />
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button
              className={`filter-btn ${showFilters ? "active" : ""}`}
              onClick={handleOpenFilters}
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
                className={`view-toggle-btn ${viewMode === "grouped" ? "active" : ""}`}
                onClick={() => setViewMode("grouped")}
              >
                <img
                  src={`${BASE}/icons/svg-1.svg`}
                  alt="Grouped view"
                  width="16"
                  height="16"
                />
              </button>
              <button
                className={`view-toggle-btn ${viewMode === "flat" ? "active" : ""}`}
                onClick={() => setViewMode("flat")}
              >
                <img
                  src={`${BASE}/icons/svg-2.svg`}
                  alt="Table view"
                  width="16"
                  height="16"
                />
              </button>
            </div>
          </div>

          {/* Worklist Content */}
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner" />
            </div>
          ) : viewMode === "grouped" ? (
            worklist && (
              <WorklistGrouped
                clients={worklist.clients}
                onMarkComplete={handleMarkComplete}
                isUpdating={updatingTaskId}
              />
            )
          ) : (
            flatWorklist && (
              <WorklistTable
                tasks={flatWorklist.tasks}
                onMarkComplete={handleMarkComplete}
                isUpdating={updatingTaskId}
              />
            )
          )}

          {/* Footer */}
          {!loading && pagination && (
            viewMode === "grouped" ? (
              <div className="worklist-footer">
                <div className="worklist-summary">
                  <span className="worklist-summary-text">
                    {totalTasks} tasks across {totalClients} clients
                  </span>
                  <div className="page-size-selector">
                    <span>Clients per page</span>
                    <div className="page-size-select">
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setPage(1);
                        }}
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                      </select>
                      <img
                        src={`${BASE}/icons/image.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalResults={pagination.totalResults}
                pageSize={pagination.pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
                showResultsText={true}
                label="Results per page"
              />
            )
          )}
        </div>

        {/* Footer */}
        <div className="footer">
          © 2026 Accenture. All rights reserved.
        </div>
      </main>

      {/* Filter Panel */}
      {showFilters && filterOptions && (
        <FilterPanel
          clients={filterOptions.clients}
          projects={filterOptions.projects}
          statuses={filterOptions.statuses}
          selectedClients={pendingFilters.clientIds}
          selectedProjects={pendingFilters.projectIds}
          selectedStatuses={pendingFilters.statuses}
          onClientChange={handleClientChange}
          onProjectChange={handleProjectChange}
          onStatusChange={handleStatusChange}
          onClearAll={handleClearAll}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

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

// Placeholder pages for navigation
function DashboardPage() {
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    getUserProfile().then(setUser).catch(console.error);
  }, []);

  return (
    <div className="app-layout">
      <Header />
      <Sidebar user={user} />
      <main className="app-main">
        <div className="main-content">
          <div className="page-header">
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Welcome to AIRE</p>
          </div>
          <div className="worklist-card">
            <div className="empty-state">
              <h3 className="empty-state-title">Dashboard coming soon</h3>
              <p className="empty-state-text">
                Navigate to Worklist to see your tasks.
              </p>
            </div>
          </div>
        </div>
        <div className="footer">
          © 2026 Accenture. All rights reserved.
        </div>
      </main>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    getUserProfile().then(setUser).catch(console.error);
  }, []);

  return (
    <div className="app-layout">
      <Header />
      <Sidebar user={user} />
      <main className="app-main">
        <div className="main-content">
          <div className="page-header">
            <h1 className="page-title">{title}</h1>
            <p className="page-subtitle">This page is under construction</p>
          </div>
          <div className="worklist-card">
            <div className="empty-state">
              <h3 className="empty-state-title">{title} coming soon</h3>
              <p className="empty-state-text">
                Navigate to Worklist to see your tasks.
              </p>
            </div>
          </div>
        </div>
        <div className="footer">
          © 2026 Accenture. All rights reserved.
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<WorklistPage />} />
      <Route path="/worklist" element={<WorklistPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
      <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
      <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
    </Routes>
  );
}
