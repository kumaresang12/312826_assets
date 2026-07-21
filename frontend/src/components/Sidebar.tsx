import { Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

const navItems = [
  { label: "Dashboard", icon: "svg-24.svg", path: "/dashboard" },
  { label: "Worklist", icon: "svg-25.svg", path: "/", active: true },
  { label: "Marketplace", icon: "svg-26.svg", path: "/marketplace" },
  { label: "Projects", icon: "svg-27.svg", path: "/projects" },
  { label: "Favorites", icon: "svg-28.svg", path: "/favorites" },
];

const sidebarProjects = [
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
        {navItems.map((item) => {
          const isActive =
            item.path === "/" ? location.pathname === "/" : location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.label}
              to={item.path}
              className={`nav-item ${isActive ? "active" : ""}`}
            >
              <div className={`nav-icon ${isActive ? "active" : ""}`}>
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt=""
                  width="22"
                  height="22"
                />
              </div>
              <span className="nav-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Projects Section */}
      <div className="sidebar-section">
        <div className="sidebar-divider" />
        <div className="sidebar-section-header">
          <span className="sidebar-section-title">Projects</span>
          <img
            src={`${BASE}/icons/svg-29.svg`}
            alt=""
            width="14"
            height="14"
            className="sidebar-section-toggle"
          />
        </div>
        <div className="sidebar-items">
          <button className="sidebar-item">
            <img
              src={`${BASE}/icons/svg-30.svg`}
              alt=""
              width="18"
              height="18"
              className="sidebar-item-icon"
            />
            <span className="sidebar-item-text">Create Project</span>
          </button>
          {sidebarProjects.map((project, index) => (
            <button key={index} className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-31.svg`}
                alt=""
                width="18"
                height="18"
                className="sidebar-item-icon"
              />
              <span className="sidebar-item-text">{project}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-divider" />

        {/* Recent Chats Section */}
        <div className="sidebar-section-header">
          <span className="sidebar-section-title">Recent Chats</span>
          <img
            src={`${BASE}/icons/svg-29.svg`}
            alt=""
            width="14"
            height="14"
            className="sidebar-section-toggle"
          />
        </div>
        <div className="sidebar-items">
          <button className="sidebar-item">
            <img
              src={`${BASE}/icons/svg-39.svg`}
              alt=""
              width="18"
              height="18"
              className="sidebar-item-icon"
            />
            <span className="sidebar-item-text">Start new chat</span>
          </button>
          {recentChats.map((chat, index) => (
            <button key={index} className="sidebar-item">
              <img
                src={`${BASE}/icons/svg-40.svg`}
                alt=""
                width="18"
                height="18"
                className="sidebar-item-icon"
              />
              <span className="sidebar-item-text">{chat}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-divider" />

        {/* Archives Section */}
        <div className="sidebar-section-header">
          <span className="sidebar-section-title">Archives</span>
          <img
            src={`${BASE}/icons/svg-46.svg`}
            alt=""
            width="14"
            height="14"
            className="sidebar-section-toggle"
          />
        </div>
      </div>

      {/* User Profile */}
      <div className="sidebar-user">
        <div className="user-avatar">
          <div
            className="user-avatar-img"
            style={{ backgroundColor: "#F3F5F7" }}
          />
          <div className="user-status" />
        </div>
        <div className="user-info">
          <div className="user-name">Matthew Hogger</div>
          <div className="user-role">Solution Architect</div>
        </div>
      </div>
    </aside>
  );
}
