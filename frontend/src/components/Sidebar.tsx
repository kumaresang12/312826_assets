import { Link, useLocation } from "react-router-dom";
import type { UserProfile } from "../types";
import { BASE } from "../api-client";

interface SidebarProps {
  user: UserProfile | null;
}

export default function Sidebar({ user }: SidebarProps) {
  const location = useLocation();

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: "svg-34.svg" },
    { path: "/", label: "Worklist", icon: "svg-35.svg" },
    { path: "/marketplace", label: "Marketplace", icon: "svg-36.svg" },
    { path: "/projects", label: "Projects", icon: "svg-37.svg" },
    { path: "/favorites", label: "Favorites", icon: "svg-38.svg" },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname === "/worklist";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="app-sidebar">
      {/* New Chat Button */}
      <div className="sidebar-new-chat">
        <button className="new-chat-btn">
          <div className="new-chat-icon">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt="AI"
              width="34"
              height="34"
            />
          </div>
          <span className="new-chat-text">New Chat</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${isActive(item.path) ? "active" : ""}`}
          >
            <div className="nav-item-icon">
              <img
                src={`${BASE}/icons/${item.icon}`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span className="nav-item-text">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Sections */}
      <div className="sidebar-sections">
        <div className="sidebar-divider" />

        {/* Projects Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>Projects</span>
            <img
              src={`${BASE}/icons/svg-39.svg`}
              alt=""
              width="14"
              height="14"
            />
          </div>
          <div className="sidebar-section-list">
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-40.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Create Project</span>
              </div>
            </button>
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-41.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Technology Rein…</span>
              </div>
            </button>
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-44.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </div>
            </button>
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Recent Chats Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-39.svg`}
              alt=""
              width="14"
              height="14"
            />
          </div>
          <div className="sidebar-section-list">
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-49.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Start new chat</span>
              </div>
            </button>
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-50.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </div>
            </button>
            <button className="sidebar-item">
              <div className="sidebar-item-content">
                <img
                  src={`${BASE}/icons/svg-52.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </div>
            </button>
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Archives Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>Archives</span>
            <img
              src={`${BASE}/icons/svg-56.svg`}
              alt=""
              width="14"
              height="14"
            />
          </div>
        </div>
      </div>

      {/* User Profile */}
      <div className="sidebar-user">
        <div className="sidebar-user-info">
          <div className="sidebar-user-avatar">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt={user?.name || "User"}
              width="42"
              height="42"
            />
          </div>
          <div className="sidebar-user-details">
            <div className="sidebar-user-name">{user?.name || "User"}</div>
            <div className="sidebar-user-role">{user?.role || "Role"}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
