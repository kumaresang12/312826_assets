import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  FolderKanban,
  Star,
  Plus,
  MessageSquare,
  Archive,
  ChevronRight,
} from 'lucide-react';
import { getUserProfile, getRecentChats } from '../api-client';
import type { UserProfile, Chat } from '../types';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
  { id: 'worklist', label: 'Worklist', icon: <ClipboardList size={20} />, path: '/' },
  { id: 'marketplace', label: 'Marketplace', icon: <Store size={20} />, path: '/marketplace' },
  { id: 'projects', label: 'Projects', icon: <FolderKanban size={20} />, path: '/projects' },
  { id: 'favorites', label: 'Favorites', icon: <Star size={20} />, path: '/favorites' },
];

export default function Sidebar() {
  const location = useLocation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, chatsData] = await Promise.all([
          getUserProfile(),
          getRecentChats(),
        ]);
        setUser(profileData);
        setRecentChats(chatsData.chats);
      } catch (error) {
        console.error('Failed to fetch sidebar data:', error);
      }
    };
    fetchData();
  }, []);

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const truncateTitle = (title: string, maxLength: number = 18): string => {
    if (title.length <= maxLength) return title;
    return title.slice(0, maxLength) + '…';
  };

  const isActive = (path: string): boolean => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/worklist';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="app-sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">A</div>
          <span className="sidebar-logo-text">AIRE Worklist</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          {navItems.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="sidebar-nav-item-icon">{item.icon}</span>
              <span className="sidebar-nav-item-text">{item.label}</span>
            </Link>
          ))}
        </div>

        <button className="sidebar-action-btn">
          <Plus size={18} />
          <span>Create Project</span>
        </button>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Recent Chats</div>
          <div className="sidebar-chats">
            {recentChats.map((chat) => (
              <div key={chat.id} className="sidebar-chat-item">
                <MessageSquare size={16} className="sidebar-chat-icon" />
                <span className="sidebar-chat-title">{truncateTitle(chat.title)}</span>
              </div>
            ))}
          </div>
          <button className="sidebar-link">
            <Plus size={14} />
            <span>Start new chat</span>
          </button>
          <button className="sidebar-link">
            <Archive size={14} />
            <span>Archives</span>
          </button>
        </div>
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">{getInitials(user.name)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-role">{user.role}</div>
            </div>
            <ChevronRight size={16} style={{ color: 'var(--color-gray-500)' }} />
          </div>
        )}
      </div>
    </aside>
  );
}
