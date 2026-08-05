import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  LayoutDashboard,
  ClipboardList,
  Store,
  FolderKanban,
  Star,
  Plus,
  Archive,
  ChevronRight,
} from 'lucide-react';
import type { UserProfile } from '../types';

interface SidebarProps {
  user: UserProfile | null;
}

const recentChats = [
  { id: '1', title: 'Technology Rein…' },
  { id: '2', title: 'Technology Reinve…' },
];

export default function Sidebar({ user }: SidebarProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">AI</div>
          <span className="sidebar-logo-text">AIRE</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <Link to="/new-chat" className="nav-item nav-item-create">
            <Plus className="nav-item-icon" />
            <span>New Chat</span>
          </Link>
        </div>

        <div className="nav-section">
          <Link
            to="/dashboard"
            className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <LayoutDashboard className="nav-item-icon" />
            <span>Dashboard</span>
          </Link>

          <Link
            to="/"
            className={`nav-item ${isActive('/') ? 'active' : ''}`}
          >
            <ClipboardList className="nav-item-icon" />
            <span>Worklist</span>
          </Link>

          <Link
            to="/marketplace"
            className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}
          >
            <Store className="nav-item-icon" />
            <span>Marketplace</span>
          </Link>

          <Link
            to="/projects"
            className={`nav-item ${isActive('/projects') ? 'active' : ''}`}
          >
            <FolderKanban className="nav-item-icon" />
            <span>Projects</span>
          </Link>

          <Link
            to="/favorites"
            className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}
          >
            <Star className="nav-item-icon" />
            <span>Favorites</span>
          </Link>
        </div>

        <div className="nav-section">
          <Link to="/create-project" className="nav-item">
            <Plus className="nav-item-icon" />
            <span>Create Project</span>
          </Link>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Recent Chats</div>
          {recentChats.map((chat) => (
            <Link
              key={chat.id}
              to={`/chat/${chat.id}`}
              className="nav-item recent-chat-item"
            >
              <MessageSquare className="nav-item-icon" />
              <span>{chat.title}</span>
            </Link>
          ))}
          <Link to="/new-chat" className="nav-item">
            <Plus className="nav-item-icon" />
            <span>Start new chat</span>
          </Link>
        </div>

        <div className="nav-section">
          <Link to="/archives" className="nav-item">
            <Archive className="nav-item-icon" />
            <span>Archives</span>
          </Link>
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
            <ChevronRight
              size={16}
              style={{ color: 'var(--color-gray-400)' }}
            />
          </div>
        )}
        <div className="copyright">© 2026 Accenture. All rights reserved.</div>
      </div>
    </aside>
  );
}
