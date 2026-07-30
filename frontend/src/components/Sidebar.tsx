/**
 * Sidebar navigation component
 */

import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BASE, getCurrentUser, getProjects, getRecentChats } from "../api-client";
import type { Chat, Project, UserProfile } from "../types";

interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  activeIcon?: string;
}

const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", path: "/dashboard", icon: "svg-24.svg" },
  { id: "worklist", label: "Worklist", path: "/", icon: "svg-25.svg" },
  { id: "marketplace", label: "Marketplace", path: "/marketplace", icon: "svg-26.svg" },
  { id: "projects", label: "Projects", path: "/projects", icon: "svg-27.svg" },
  { id: "favorites", label: "Favorites", path: "/favorites", icon: "svg-28.svg" },
];

export default function Sidebar() {
  const location = useLocation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(console.error);
    
    getProjects()
      .then((res) => setProjects(res.items.slice(0, 3)))
      .catch(console.error);
    
    getRecentChats(3)
      .then((res) => setChats(res.items))
      .catch(console.error);
  }, []);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const truncateText = (text: string, maxLength: number = 18) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + "…";
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-new-chat">
        <Link to="/new-chat" className="new-chat-btn">
          <div className="new-chat-icon">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt=""
              width={34}
              height={34}
            />
          </div>
          <span className="new-chat-text">New Chat</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <Link
            key={item.id}
            to={item.path}
            className={`nav-item ${isActive(item.path) ? "active" : ""}`}
          >
            <div className="nav-item-icon">
              <img
                src={`${BASE}/icons/${item.icon}`}
                alt=""
                width={22}
                height={22}
              />
            </div>
            <span className="nav-item-text">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-sections">
        <div className="sidebar-divider" />

        {/* Projects Section */}
        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => setProjectsExpanded(!projectsExpanded)}
          >
            <span className="section-title">Projects</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width={14}
              height={14}
              className="section-expand-icon"
              style={{
                transform: projectsExpanded ? "rotate(0deg)" : "rotate(-90deg)",
                transition: "transform 0.2s",
              }}
            />
          </button>

          {projectsExpanded && (
            <div className="section-list">
              <Link to="/projects/new" className="section-item">
                <div className="section-item-content">
                  <img
                    src={`${BASE}/icons/svg-30.svg`}
                    alt=""
                    width={18}
                    height={18}
                    className="section-item-icon"
                  />
                  <span className="section-item-text">Create Project</span>
                </div>
              </Link>
              {projects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="section-item"
                >
                  <div className="section-item-content">
                    <img
                      src={`${BASE}/icons/svg-31.svg`}
                      alt=""
                      width={18}
                      height={18}
                      className="section-item-icon"
                    />
                    <span className="section-item-text">
                      {truncateText(project.name)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-divider" />

        {/* Recent Chats Section */}
        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => setChatsExpanded(!chatsExpanded)}
          >
            <span className="section-title">Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              width={14}
              height={14}
              className="section-expand-icon"
              style={{
                transform: chatsExpanded ? "rotate(0deg)" : "rotate(-90deg)",
                transition: "transform 0.2s",
              }}
            />
          </button>

          {chatsExpanded && (
            <div className="section-list">
              <Link to="/chats/new" className="section-item">
                <div className="section-item-content">
                  <img
                    src={`${BASE}/icons/svg-39.svg`}
                    alt=""
                    width={18}
                    height={18}
                    className="section-item-icon"
                  />
                  <span className="section-item-text">Start new chat</span>
                </div>
              </Link>
              {chats.map((chat) => (
                <Link
                  key={chat.id}
                  to={`/chats/${chat.id}`}
                  className="section-item"
                >
                  <div className="section-item-content">
                    <img
                      src={`${BASE}/icons/svg-40.svg`}
                      alt=""
                      width={18}
                      height={18}
                      className="section-item-icon"
                    />
                    <span className="section-item-text">
                      {truncateText(chat.title)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-divider" />

        {/* Archives Section */}
        <div className="sidebar-section">
          <button className="section-header">
            <span className="section-title">Archives</span>
            <img
              src={`${BASE}/icons/svg-46.svg`}
              alt=""
              width={14}
              height={14}
              className="section-expand-icon"
            />
          </button>
        </div>
      </div>

      {/* User Profile */}
      <div className="sidebar-user">
        <div className="user-profile">
          <div className="user-avatar">
            <div
              className="user-avatar-img"
              style={{
                background: "#F3F5F7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
                fontWeight: 500,
                color: "#75787A",
              }}
            >
              {user?.name
                ?.split(" ")
                .map((n) => n[0])
                .join("") || "MH"}
            </div>
            <div className="user-online-indicator" />
          </div>
          <div className="user-info">
            <span className="user-name">{user?.name || "Matthew Hogger"}</span>
            <span className="user-role">{user?.role || "Solution Architect"}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
