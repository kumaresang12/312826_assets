import { Outlet, Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

// Simple SVG icons
const LayoutGridIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

const UsersIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export default function Layout() {
  const location = useLocation();
  const isProjectsActive = location.pathname.startsWith("/projects");
  const isUsersActive = location.pathname.startsWith("/users");

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="app-sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <img
              src={`${BASE}/icons/vector-23.svg`}
              alt="Planify"
              width="28"
              height="28"
              style={{ filter: "brightness(0) invert(1)" }}
            />
          </div>
          <span className="sidebar-logo-text">Planify</span>
        </div>

        {/* Navigation */}
        <div className="sidebar-section">
          <div className="sidebar-section-label">MENU</div>
        </div>
        <nav className="sidebar-nav">
          <Link
            to="/projects"
            className={`sidebar-nav-item ${isProjectsActive ? "active" : ""}`}
          >
            <LayoutGridIcon />
            <span>Projects</span>
          </Link>
          <Link
            to="/users"
            className={`sidebar-nav-item ${isUsersActive ? "active" : ""}`}
          >
            <UsersIcon />
            <span>Users</span>
          </Link>
        </nav>

        {/* Workspace section label */}
        <div className="sidebar-section" style={{ marginTop: "16px" }}>
          <div className="sidebar-section-label">WORKSPACE</div>
        </div>

        {/* Current user */}
        <div className="sidebar-workspace">
          <div
            className="avatar lg"
            style={{ background: "#6366F1" }}
          >
            YO
          </div>
          <div className="sidebar-workspace-info">
            <div className="sidebar-workspace-name">You</div>
            <div className="sidebar-workspace-email">you@acme.com</div>
          </div>
          <button className="sidebar-workspace-menu">⋮</button>
        </div>
      </aside>

      {/* Main content area */}
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
