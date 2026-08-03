import { Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: "svg-24.svg" },
  { path: "/", label: "Worklist", icon: "svg-25.svg" },
  { path: "/marketplace", label: "Marketplace", icon: "svg-26.svg" },
  { path: "/projects", label: "Projects", icon: "svg-27.svg" },
  { path: "/favorites", label: "Favorites", icon: "svg-28.svg" },
];

const projects = [
  "Technology Rein…",
  "Technology Reinve…",
  "Technology Reinve…",
];

const recentChats = [
  "Technology Reinve…",
  "Technology Reinve…",
  "Technology Reinve…",
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button className="new-chat-btn">
          <div className="new-chat-icon">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt=""
              width="34"
              height="34"
            />
          </div>
          <span className="new-chat-text">New Chat</span>
        </button>
      </div>

      <nav className="nav-menu">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? "active" : ""}`}
          >
            <span className="nav-icon">
              <img
                src={`${BASE}/icons/${item.icon}`}
                alt=""
                width="22"
                height="22"
                className="icon"
              />
            </span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-sections">
        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <button className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width="14"
              height="14"
              className="sidebar-section-chevron"
            />
          </button>
          <div className="sidebar-section-list">
            <button className="sidebar-list-item">
              <img
                src={`${BASE}/icons/svg-30.svg`}
                alt=""
                width="18"
                height="18"
                className="sidebar-list-item-icon"
              />
              <span className="sidebar-list-item-text">Create Project</span>
            </button>
            {projects.map((project, idx) => (
              <button key={idx} className="sidebar-list-item">
                <img
                  src={`${BASE}/icons/svg-31.svg`}
                  alt=""
                  width="18"
                  height="18"
                  className="sidebar-list-item-icon"
                />
                <span className="sidebar-list-item-text">{project}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <button className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width="14"
              height="14"
              className="sidebar-section-chevron"
            />
          </button>
          <div className="sidebar-section-list">
            <button className="sidebar-list-item">
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                width="18"
                height="18"
                className="sidebar-list-item-icon"
              />
              <span className="sidebar-list-item-text">Start new chat</span>
            </button>
            {recentChats.map((chat, idx) => (
              <button key={idx} className="sidebar-list-item">
                <img
                  src={`${BASE}/icons/svg-40.svg`}
                  alt=""
                  width="18"
                  height="18"
                  className="sidebar-list-item-icon"
                />
                <span className="sidebar-list-item-text">{chat}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <button className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img
              src={`${BASE}/icons/svg-46.svg`}
              alt=""
              width="14"
              height="14"
              className="sidebar-section-chevron"
            />
          </button>
        </div>
      </div>

      <div className="user-profile">
        <div className="user-profile-content">
          <div className="user-avatar-container">
            <div className="user-avatar">
              <div
                style={{
                  width: 42,
                  height: 42,
                  background: "var(--color-surface-light)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  fontWeight: 500,
                  color: "var(--color-text-secondary)",
                }}
              >
                MH
              </div>
            </div>
            <div className="user-status-indicator" />
          </div>
          <div className="user-info">
            <span className="user-name">Matthew Hogger</span>
            <span className="user-role">Solution Architect</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
