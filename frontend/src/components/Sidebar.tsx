import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  Store,
  FolderKanban,
  Star,
  Plus,
  MessageSquare,
  Archive,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { getUserProfile } from "../api-client";
import type { UserProfile, RecentChat } from "../types";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [recentChats, setRecentChats] = useState<RecentChat[]>([]);

  useEffect(() => {
    async function loadUserProfile() {
      try {
        const data = await getUserProfile();
        setUser(data.user);
        setRecentChats(data.recent_chats);
      } catch (error) {
        console.error("Failed to load user profile:", error);
      }
    }
    loadUserProfile();
  }, []);

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/", label: "Worklist", icon: ListTodo },
    { path: "/marketplace", label: "Marketplace", icon: Store },
    { path: "/projects", label: "Projects", icon: FolderKanban },
    { path: "/favorites", label: "Favorites", icon: Star },
  ];

  const isActive = (path: string) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const truncateName = (name: string, maxLength: number = 16) => {
    if (name.length <= maxLength) return name;
    return name.slice(0, maxLength) + "…";
  };

  return (
    <>
      <div
        className={`filter-panel-overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
        style={{ display: "none" }}
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Sparkles size={18} color="white" />
            </div>
            <span className="sidebar-logo-text">AIRE</span>
          </Link>
        </div>

        <button className="sidebar-new-chat">
          <Plus size={16} />
          New Chat
        </button>

        <nav className="sidebar-nav">
          <ul className="sidebar-nav-list">
            {navItems.map((item) => (
              <li key={item.path} className="sidebar-nav-item">
                <Link
                  to={item.path}
                  className={`sidebar-nav-link ${isActive(item.path) ? "active" : ""}`}
                  onClick={onClose}
                >
                  <item.icon className="icon" size={20} />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="sidebar-section">
            <button
              className="sidebar-nav-link"
              style={{ width: "100%", border: "none", background: "none", cursor: "pointer" }}
            >
              <Plus className="icon" size={20} />
              Create Project
            </button>
          </div>

          <div className="sidebar-divider" />

          {recentChats.length > 0 && (
            <div className="sidebar-recent-chats">
              <div className="sidebar-section-title">Recent Chats</div>
              {recentChats.map((chat) => (
                <Link
                  key={chat.id}
                  to={`/projects/${chat.project_id}`}
                  className="sidebar-recent-chat-item"
                  onClick={onClose}
                >
                  <MessageSquare size={16} />
                  <span className="chat-name">{truncateName(chat.project_name)}</span>
                </Link>
              ))}
              <button
                className="sidebar-recent-chat-item"
                style={{ width: "100%", border: "none", background: "none", cursor: "pointer", textAlign: "left" }}
              >
                <Plus size={16} />
                <span>Start new chat</span>
              </button>
            </div>
          )}

          <div className="sidebar-section">
            <Link to="/archives" className="sidebar-nav-link" onClick={onClose}>
              <Archive className="icon" size={20} />
              Archives
            </Link>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {user ? getInitials(user.name) : "?"}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || "Loading..."}</div>
              <div className="sidebar-user-role">{user?.role || ""}</div>
            </div>
            <ChevronDown size={16} color="#9CA3AF" />
          </div>
        </div>
      </aside>
    </>
  );
}
