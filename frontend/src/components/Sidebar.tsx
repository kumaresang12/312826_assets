import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  FolderKanban,
  Star,
  Plus,
  MessageSquare,
  Archive,
  ChevronDown,
} from "lucide-react";
import { getCurrentUser, getRecentChats } from "../api-client";
import type { UserProfile, RecentChat } from "../types";

const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Worklist", icon: ClipboardList, path: "/" },
  { label: "Marketplace", icon: Store, path: "/marketplace" },
  { label: "Projects", icon: FolderKanban, path: "/projects" },
  { label: "Favorites", icon: Star, path: "/favorites" },
];

export default function Sidebar() {
  const location = useLocation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [recentChats, setRecentChats] = useState<RecentChat[]>([]);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(console.error);

    getRecentChats()
      .then(setRecentChats)
      .catch(console.error);
  }, []);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Link to="/" className="sidebar-logo">
          <div className="sidebar-logo-icon">A</div>
          <span className="sidebar-logo-text">AIRE</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.path);
              const Icon = item.icon;
              return (
                <li key={item.path} className="nav-item">
                  <Link
                    to={item.path}
                    className={`nav-link ${isActive ? "active" : ""}`}
                  >
                    <Icon className="nav-link-icon" size={20} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="nav-section">
          <button className="create-project-btn">
            <Plus size={16} />
            Create Project
          </button>
        </div>

        <div className="nav-section">
          <h3 className="nav-section-title">Recent Chats</h3>
          {recentChats.length > 0 ? (
            <ul className="recent-chats-list">
              {recentChats.map((chat) => (
                <li key={chat.id} className="recent-chat-item">
                  <MessageSquare className="recent-chat-icon" size={16} />
                  <span>{chat.project_name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="nav-section-empty" style={{ 
              fontSize: "var(--font-size-sm)", 
              color: "var(--color-gray-500)",
              padding: "0 var(--space-3)"
            }}>
              No recent chats
            </p>
          )}
          <button className="new-chat-btn">
            <Plus size={14} />
            New Chat
          </button>
        </div>
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div className="user-profile">
            <div className="user-avatar">{getInitials(user.name)}</div>
            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.role}</div>
            </div>
            <ChevronDown size={16} color="var(--color-gray-400)" />
          </div>
        )}
        <Link to="/archives" className="archives-link">
          <Archive size={16} />
          Archives
        </Link>
      </div>
    </aside>
  );
}
