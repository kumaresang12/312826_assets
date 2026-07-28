import { Bell, Search, Moon, MessageCircle } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

import { BASE } from "../api-client";
import type { ChatResponse, UserResponse } from "../types";
import { truncate } from "../utils/truncate";

interface SidebarProps {
  user: UserResponse | null;
  chats: ChatResponse[];
}

const navItems = [
  { label: "Dashboard", to: "/dashboard", icon: "home-05.svg" },
  { label: "Worklist", to: "/worklist", icon: "clipboard-check.svg" },
  { label: "Marketplace", to: "/marketplace", icon: "grid-01.svg" },
  { label: "Projects", to: "/projects", icon: "layers-three-02.svg" },
  { label: "Favorites", to: "/favorites", icon: "folder-check.svg" },
];

export function Header() {
  return (
    <header className="top-header">
      <Link className="brand-link" to="/">
        <img className="brand-mark icon" src={`${BASE}/icons/group-2061-3.svg`} width="24" height="24" alt="" />
        <span className="brand-divider" />
        <strong>REINVENTION.AI</strong>
      </Link>
      <div className="header-actions" aria-label="Header actions">
        <button className="header-icon-button" type="button" aria-label="Search">
          <Search size={20} strokeWidth={1.6} />
        </button>
        <button className="header-icon-button" type="button" aria-label="Toggle theme">
          <Moon size={20} strokeWidth={1.6} />
        </button>
        <button className="header-icon-button" type="button" aria-label="Notifications">
          <Bell size={20} strokeWidth={1.6} />
          <span className="notification-dot" />
        </button>
      </div>
    </header>
  );
}

export function Sidebar({ user, chats }: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <div>
        <div className="sidebar-top">
          <Link className="new-chat-link" to="/chat/new">
            <span className="sidebar-icon-circle">
              <img className="icon" src={`${BASE}/icons/stars-01.svg`} width="22" height="22" alt="" />
            </span>
            <span>New Chat</span>
          </Link>
        </div>
        <nav className="nav-section" aria-label="Main menu">
          {navItems.map((item) => (
            <NavLink key={item.to} className={({ isActive }) => `nav-link${isActive || (item.to === "/worklist" && location.pathname.startsWith("/worklist")) ? " active" : ""}`} to={item.to}>
              <span className="sidebar-icon-circle">
                <img className="icon" src={`${BASE}/icons/${item.icon}`} width="22" height="22" alt="" />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-scroll">
        <section className="sidebar-group">
          <div className="sidebar-group-header">Projects</div>
          <Link className="sidebar-small-link" to="/projects/create">
            <img className="icon" src={`${BASE}/icons/folder-plus.svg`} width="18" height="18" alt="" />
            <span>Create Project</span>
          </Link>
          {["Technology Reinvention", "Technology Reinvention Actions", "Technology Reinvention Roadmap"].map((project) => (
            <Link className="sidebar-small-link" key={project} to="/projects">
              <img className="icon" src={`${BASE}/icons/folder-check.svg`} width="18" height="18" alt="" />
              <span title={project}>{truncate(project, 20)}</span>
            </Link>
          ))}
        </section>

        <section className="sidebar-group">
          <div className="sidebar-group-header">Recent Chats</div>
          <Link className="sidebar-small-link" to="/chat/new">
            <img className="icon" src={`${BASE}/icons/message-plus-circle.svg`} width="18" height="18" alt="" />
            <span>Start new chat</span>
          </Link>
          {chats.slice(0, 3).map((chat) => (
            <Link className="sidebar-small-link" key={chat.id} to="/chat/new">
              <img className="icon" src={`${BASE}/icons/message-circle-01.svg`} width="18" height="18" alt="" />
              <span title={chat.title}>{truncate(chat.title, 20)}</span>
            </Link>
          ))}
        </section>

        <section className="sidebar-group">
          <div className="sidebar-group-header">Archives</div>
        </section>
      </div>

      <div className="user-card">
        <span className="avatar" aria-hidden="true">MH</span>
        <div>
          <p className="user-name">{user?.name ?? "Matthew Hogger"}</p>
          <p className="user-role">{user?.role ?? "Solution Architect"}</p>
        </div>
      </div>
    </aside>
  );
}

export function FloatingChatButton() {
  return (
    <Link className="floating-chat" to="/chat/new" aria-label="AI Chat">
      <MessageCircle size={24} />
    </Link>
  );
}
