import { Outlet, Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

export default function Layout() {
  const location = useLocation();
  const isWorklist = location.pathname.includes("/worklist");

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="header">
        <Link to="/dashboard" className="header-logo">
          <img
            src={`${BASE}/icons/group-2061-1.svg`}
            alt="Logo"
            className="header-logo-icon"
            width="24"
            height="24"
          />
          <div className="header-logo-divider" />
          <span className="header-logo-brand">REINVENTION.AI</span>
        </Link>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" width="20" height="20" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" width="20" height="20" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" width="20" height="20" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link to="/dashboard" className="sidebar-nav-item">
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" width="22" height="22" />
            </div>
            <span>New Chat</span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <Link
            to="/dashboard"
            className={`sidebar-nav-item ${location.pathname === "/dashboard" ? "active" : ""}`}
          >
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-34.svg`} alt="" width="22" height="22" />
            </div>
            <span>Dashboard</span>
          </Link>
          <Link
            to="/worklist"
            className={`sidebar-nav-item ${isWorklist ? "active" : ""}`}
          >
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-35.svg`} alt="" width="22" height="22" />
            </div>
            <span>Worklist</span>
          </Link>
          <Link to="#" className="sidebar-nav-item">
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-36.svg`} alt="" width="22" height="22" />
            </div>
            <span>Marketplace</span>
          </Link>
          <Link to="#" className="sidebar-nav-item">
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-37.svg`} alt="" width="22" height="22" />
            </div>
            <span>Projects</span>
          </Link>
          <Link to="#" className="sidebar-nav-item">
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-38.svg`} alt="" width="22" height="22" />
            </div>
            <span>Favorites</span>
          </Link>
        </nav>

        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                className="sidebar-section-chevron"
                width="14"
                height="14"
              />
            </div>
            <div className="sidebar-section-list">
              <Link to="#" className="sidebar-section-item">
                <img src={`${BASE}/icons/svg-40.svg`} alt="" width="18" height="18" />
                <span>Create Project</span>
              </Link>
              <Link to="#" className="sidebar-section-item">
                <img src={`${BASE}/icons/svg-41.svg`} alt="" width="18" height="18" />
                <span>Technology Rein…</span>
              </Link>
              <Link to="#" className="sidebar-section-item">
                <img src={`${BASE}/icons/svg-44.svg`} alt="" width="18" height="18" />
                <span>Technology Reinve…</span>
              </Link>
            </div>
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                className="sidebar-section-chevron"
                width="14"
                height="14"
              />
            </div>
            <div className="sidebar-section-list">
              <Link to="#" className="sidebar-section-item">
                <img src={`${BASE}/icons/svg-49.svg`} alt="" width="18" height="18" />
                <span>Start new chat</span>
              </Link>
              <Link to="#" className="sidebar-section-item">
                <img src={`${BASE}/icons/svg-50.svg`} alt="" width="18" height="18" />
                <span>Technology Reinve…</span>
              </Link>
            </div>
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img
                src={`${BASE}/icons/svg-56.svg`}
                alt=""
                className="sidebar-section-chevron"
                width="14"
                height="14"
              />
            </div>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <div className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="page-content">
          <Outlet />
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>

      {/* FAB */}
      <button className="fab-button">
        <img src={`${BASE}/icons/stars-01.svg`} alt="AI Chat" width="28" height="28" />
      </button>
    </div>
  );
}
