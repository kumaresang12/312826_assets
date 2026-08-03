/**
 * Sidebar Component
 * Navigation, recent chats, and user profile
 */

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  FolderKanban,
  Star,
  Plus,
  MessageSquarePlus,
  MessageSquare,
  Settings,
} from 'lucide-react';
import { getRecentChats, getUserProfile } from '../api-client';
import type { Chat, User } from '../types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const mainNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="nav-icon" /> },
  { label: 'Worklist', path: '/', icon: <ClipboardList className="nav-icon" /> },
  { label: 'Marketplace', path: '/marketplace', icon: <Store className="nav-icon" /> },
  { label: 'Projects', path: '/projects', icon: <FolderKanban className="nav-icon" /> },
  { label: 'Favorites', path: '/favorites', icon: <Star className="nav-icon" /> },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [userProfile, chats] = await Promise.all([
          getUserProfile(),
          getRecentChats(5),
        ]);
        setUser(userProfile);
        setRecentChats(chats);
      } catch (error) {
        console.error('Failed to load sidebar data:', error);
      }
    }
    loadData();
  }, []);

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (path: string): boolean => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/worklist');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {isOpen && onClose && (
        <div
          className="filter-panel-overlay"
          onClick={onClose}
          role="button"
          aria-label="Close sidebar"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
        />
      )}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">AI</div>
            <span className="sidebar-logo-text">AIRE Worklist</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {/* New Chat Button */}
          <button className="sidebar-new-chat" type="button">
            <MessageSquarePlus className="nav-icon" />
            <span>New Chat</span>
          </button>

          {/* Main Navigation */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">Menu</div>
            {mainNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={onClose}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Create Project */}
          <div className="sidebar-section">
            <Link to="/projects/new" className="sidebar-nav-item" onClick={onClose}>
              <Plus className="nav-icon" />
              <span>Create Project</span>
            </Link>
          </div>

          {/* Recent Chats */}
          {recentChats.length > 0 && (
            <div className="sidebar-section">
              <div className="sidebar-section-title">Recent Chats</div>
              <div className="recent-chats-list">
                {recentChats.map((chat) => (
                  <div key={chat.id} className="recent-chat-item">
                    <MessageSquare className="nav-icon" />
                    <span className="chat-title" title={chat.title}>
                      {chat.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Footer with User Profile */}
        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="user-avatar">{getInitials(user.name)}</div>
              <div className="user-info">
                <div className="user-name" title={user.name}>
                  {user.name}
                </div>
                <div className="user-role" title={user.role}>
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                className="filter-panel-close"
                aria-label="Settings"
              >
                <Settings size={18} />
              </button>
            </div>
          )}
          <div className="sidebar-copyright">© 2026 Accenture. All rights reserved.</div>
        </div>
      </aside>
    </>
  );
}
