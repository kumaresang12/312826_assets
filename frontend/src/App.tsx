import { useState, useEffect, useCallback } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import type {
  WorklistTask,
  ClientGroup,
  Client,
  Project,
  FilterState,
} from "./types";
import {
  getTasks,
  getGroupedTasks,
  getClients,
  getProjects,
  updateTask,
  BASE,
} from "./api-client";
import WorklistTable from "./components/WorklistTable";
import WorklistGrouped from "./components/WorklistGrouped";
import FilterModal from "./components/FilterModal";

function App() {
  const location = useLocation();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [groupedTasks, setGroupedTasks] = useState<ClientGroup[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "grouped">("table");
  const [showFilter, setShowFilter] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<FilterState>({
    client_ids: [],
    project_ids: [],
    statuses: [],
    search: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [clientsData, projectsData] = await Promise.all([
        getClients(),
        getProjects(),
      ]);
      setClients(clientsData);
      setProjects(projectsData);

      if (viewMode === "table") {
        const tasksData = await getTasks({
          client_id: filters.client_ids[0],
          status: filters.statuses[0],
          search: searchTerm || undefined,
        });
        setTasks(tasksData);
      } else {
        const groupedData = await getGroupedTasks({
          client_ids: filters.client_ids.length ? filters.client_ids : undefined,
          project_ids: filters.project_ids.length ? filters.project_ids : undefined,
          statuses: filters.statuses.length ? filters.statuses : undefined,
          search: searchTerm || undefined,
        });
        setGroupedTasks(groupedData);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }, [viewMode, filters, searchTerm]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkCompleted = async (taskId: string) => {
    try {
      await updateTask(taskId, { completed: true });
      await loadData();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    setShowFilter(false);
  };

  const activeFilterCount =
    filters.client_ids.length +
    filters.project_ids.length +
    filters.statuses.length;

  const isWorklistPage = location.pathname === "/" || location.pathname === "/worklist";

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        {/* New Chat Button */}
        <div className="sidebar-new-chat">
          <button className="new-chat-btn">
            <div className="new-chat-icon">
              <img
                src={`${BASE}/icons/group-2061.svg`}
                alt=""
                width="34"
                height="34"
              />
            </div>
            <span>New Chat</span>
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="sidebar-nav">
          <Link
            to="/"
            className={`nav-item ${location.pathname === "/" && !isWorklistPage ? "active" : ""}`}
          >
            <div className="nav-icon-wrapper">
              <img
                src={`${BASE}/icons/svg-24.svg`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span>Dashboard</span>
          </Link>

          <Link
            to="/worklist"
            className={`nav-item ${isWorklistPage ? "active" : ""}`}
          >
            <div className={`nav-icon-wrapper ${isWorklistPage ? "active" : ""}`}>
              <img
                src={`${BASE}/icons/svg-25.svg`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span>Worklist</span>
          </Link>

          <Link
            to="/marketplace"
            className={`nav-item ${location.pathname === "/marketplace" ? "active" : ""}`}
          >
            <div className="nav-icon-wrapper">
              <img
                src={`${BASE}/icons/svg-26.svg`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span>Marketplace</span>
          </Link>

          <Link
            to="/projects"
            className={`nav-item ${location.pathname === "/projects" ? "active" : ""}`}
          >
            <div className="nav-icon-wrapper">
              <img
                src={`${BASE}/icons/svg-27.svg`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span>Projects</span>
          </Link>

          <Link
            to="/favorites"
            className={`nav-item ${location.pathname === "/favorites" ? "active" : ""}`}
          >
            <div className="nav-icon-wrapper">
              <img
                src={`${BASE}/icons/svg-28.svg`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span>Favorites</span>
          </Link>
        </nav>

        {/* Projects Section */}
        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <button className="sidebar-section-header">
            <span>Projects</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width="14"
              height="14"
              className="section-chevron"
            />
          </button>
          <div className="sidebar-section-content">
            <button className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-30.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Create Project</span>
            </button>
            <button className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-31.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Technology Rein…</span>
            </button>
            <button className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-34.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Technology Reinve…</span>
            </button>
          </div>
        </div>

        {/* Recent Chats Section */}
        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <button className="sidebar-section-header">
            <span>Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width="14"
              height="14"
              className="section-chevron"
            />
          </button>
          <div className="sidebar-section-content">
            <button className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Start new chat</span>
            </button>
            <button className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-40.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Technology Reinve…</span>
            </button>
          </div>
        </div>

        {/* Archives Section */}
        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <button className="sidebar-section-header">
            <span>Archives</span>
            <img
              src={`${BASE}/icons/svg-46.svg`}
              alt=""
              width="14"
              height="14"
              className="section-chevron"
            />
          </button>
        </div>

        {/* User Profile */}
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              <span>MH</span>
              <div className="user-status-dot" />
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="header">
          <div className="header-brand">
            <img
              src={`${BASE}/icons/vector-29.svg`}
              alt=""
              width="25"
              height="26"
              className="header-logo-mark"
            />
            <div className="header-logo-divider" />
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt=""
              width="24"
              height="24"
            />
            <span className="header-brand-text">REINVENTION.AI</span>
          </div>

          <div className="header-actions">
            <button className="header-icon-btn">
              <img
                src={`${BASE}/icons/svg-21.svg`}
                alt="Search"
                width="20"
                height="20"
              />
            </button>
            <button className="header-icon-btn">
              <img
                src={`${BASE}/icons/svg-22.svg`}
                alt="Settings"
                width="20"
                height="20"
              />
            </button>
            <button className="header-icon-btn notification-btn">
              <img
                src={`${BASE}/icons/svg-23.svg`}
                alt="Notifications"
                width="20"
                height="20"
              />
              <span className="notification-dot" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="page-content">
          <Routes>
            <Route
              path="/"
              element={
                <WorklistPage
                  tasks={tasks}
                  groupedTasks={groupedTasks}
                  clients={clients}
                  projects={projects}
                  loading={loading}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  activeFilterCount={activeFilterCount}
                  onShowFilter={() => setShowFilter(true)}
                  onMarkCompleted={handleMarkCompleted}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                />
              }
            />
            <Route
              path="/worklist"
              element={
                <WorklistPage
                  tasks={tasks}
                  groupedTasks={groupedTasks}
                  clients={clients}
                  projects={projects}
                  loading={loading}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  activeFilterCount={activeFilterCount}
                  onShowFilter={() => setShowFilter(true)}
                  onMarkCompleted={handleMarkCompleted}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                />
              }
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
        </div>

        {/* Footer */}
        <footer className="footer">
          <span>© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>

      {/* Filter Modal */}
      {showFilter && (
        <FilterModal
          clients={clients}
          projects={projects}
          filters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilter(false)}
        />
      )}

      {/* FAB */}
      <button className="fab">
        <div className="fab-icon" />
      </button>
    </div>
  );
}

interface WorklistPageProps {
  tasks: WorklistTask[];
  groupedTasks: ClientGroup[];
  clients: Client[];
  projects: Project[];
  loading: boolean;
  viewMode: "table" | "grouped";
  setViewMode: (mode: "table" | "grouped") => void;
  activeFilterCount: number;
  onShowFilter: () => void;
  onMarkCompleted: (taskId: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

function WorklistPage({
  tasks,
  groupedTasks,
  loading,
  viewMode,
  setViewMode,
  activeFilterCount,
  onShowFilter,
  onMarkCompleted,
  searchTerm,
  onSearchChange,
}: WorklistPageProps) {
  return (
    <>
      <div className="page-header">
        <div className="page-header-top">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
      </div>

      <div className="worklist-toolbar">
        <div className="search-box">
          <img
            src={`${BASE}/icons/svg.svg`}
            alt=""
            width="16"
            height="16"
            className="search-icon"
          />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <button
          className={`filter-btn ${activeFilterCount > 0 ? "active" : ""}`}
          onClick={onShowFilter}
        >
          <div className="filter-icon" />
        </button>

        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === "table" ? "active" : ""}`}
            onClick={() => setViewMode("table")}
            title="Table View"
          >
            <img
              src={`${BASE}/icons/svg-1.svg`}
              alt=""
              width="16"
              height="16"
            />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === "grouped" ? "active" : ""}`}
            onClick={() => setViewMode("grouped")}
            title="Grouped View"
          >
            <img
              src={`${BASE}/icons/svg-2.svg`}
              alt=""
              width="16"
              height="16"
            />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : viewMode === "table" ? (
        <WorklistTable tasks={tasks} onMarkCompleted={onMarkCompleted} />
      ) : (
        <WorklistGrouped groups={groupedTasks} onMarkCompleted={onMarkCompleted} />
      )}
    </>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <div className="page-header">
        <div className="page-header-top">
          <h1 className="page-title">{title}</h1>
        </div>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <div className="empty-state-description">
          This page is under construction.
        </div>
      </div>
    </>
  );
}

export default App;
