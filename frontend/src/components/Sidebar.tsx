/**
 * Sidebar component with navigation items and user profile.
 */

import { Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

interface NavItem {
  label: string;
  path: string;
  icon: string;
  activeIcon?: string;
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: `${BASE}/icons/svg-34.svg`,
  },
  {
    label: "Worklist",
    path: "/",
    icon: `${BASE}/icons/svg-35.svg`,
    activeIcon: `${BASE}/icons/svg-35.svg`,
  },
  {
    label: "Marketplace",
    path: "/marketplace",
    icon: `${BASE}/icons/svg-36.svg`,
  },
  {
    label: "Projects",
    path: "/projects",
    icon: `${BASE}/icons/svg-37.svg`,
  },
  {
    label: "Favorites",
    path: "/favorites",
    icon: `${BASE}/icons/svg-38.svg`,
  },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      {/* New Chat Button */}
      <div className="sidebar-new-chat">
        <button className="sidebar-new-chat-btn">
          <div className="sidebar-new-chat-icon">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt="AI"
              width="34"
              height="34"
            />
          </div>
          <span className="sidebar-new-chat-text">New Chat</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
            >
              <div className="sidebar-nav-icon">
                <img
                  src={item.icon}
                  alt={item.label}
                  width="22"
                  height="22"
                  style={isActive ? { filter: "brightness(0) invert(1)" } : {}}
                />
              </div>
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Middle Section */}
      <div className="sidebar-middle">
        <div className="sidebar-divider" />

        {/* Projects Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img
              src={`${BASE}/icons/svg-39.svg`}
              alt="Expand"
              width="14"
              height="14"
              className="sidebar-section-icon"
            />
          </div>
          <div className="sidebar-section-list">
            <div className="sidebar-section-item">
              <img
                src={`${BASE}/icons/svg-40.svg`}
                alt="Add"
                width="18"
                height="18"
                className="sidebar-section-item-icon"
              />
              <span className="sidebar-section-item-text">Create Project</span>
            </div>
            <div className="sidebar-section-item">
              <img
                src={`${BASE}/icons/svg-41.svg`}
                alt="Project"
                width="18"
                height="18"
                className="sidebar-section-item-icon"
              />
              <span className="sidebar-section-item-text">
                Technology Rein…
              </span>
            </div>
            <div className="sidebar-section-item">
              <img
                src={`${BASE}/icons/svg-44.svg`}
                alt="Project"
                width="18"
                height="18"
                className="sidebar-section-item-icon"
              />
              <span className="sidebar-section-item-text">
                Technology Reinve…
              </span>
            </div>
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Recent Chats Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-39.svg`}
              alt="Expand"
              width="14"
              height="14"
              className="sidebar-section-icon"
            />
          </div>
          <div className="sidebar-section-list">
            <div className="sidebar-section-item">
              <img
                src={`${BASE}/icons/svg-49.svg`}
                alt="Chat"
                width="18"
                height="18"
                className="sidebar-section-item-icon"
              />
              <span className="sidebar-section-item-text">Start new chat</span>
            </div>
            <div className="sidebar-section-item">
              <img
                src={`${BASE}/icons/svg-50.svg`}
                alt="Chat"
                width="18"
                height="18"
                className="sidebar-section-item-icon"
              />
              <span className="sidebar-section-item-text">
                Technology Reinve…
              </span>
            </div>
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Archives Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img
              src={`${BASE}/icons/svg-56.svg`}
              alt="Expand"
              width="14"
              height="14"
              className="sidebar-section-icon"
            />
          </div>
        </div>
      </div>

      {/* User Profile */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            <div
              className="sidebar-avatar-img"
              style={{
                background: "#F3F5F7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
                fontWeight: 500,
                color: "#1B203C",
              }}
            >
              MH
            </div>
            <div className="sidebar-avatar-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
