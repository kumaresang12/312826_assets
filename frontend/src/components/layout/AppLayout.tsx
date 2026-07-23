import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  FileText,
  Settings,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  CalendarDays,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { UserRole } from '../../types';

interface AppLayoutProps {
  children: ReactNode;
}

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
  roles?: UserRole[];
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    title: 'Management',
    items: [
      { path: '/students', label: 'Students', icon: <Users size={20} />, roles: ['ADMIN', 'TEACHER'] },
      { path: '/teachers', label: 'Teachers', icon: <GraduationCap size={20} />, roles: ['ADMIN'] },
      { path: '/classes', label: 'Classes', icon: <BookOpen size={20} />, roles: ['ADMIN'] },
      { path: '/subjects', label: 'Subjects', icon: <BookOpen size={20} />, roles: ['ADMIN'] },
    ],
  },
  {
    title: 'Attendance',
    items: [
      { path: '/attendance', label: 'Attendance', icon: <ClipboardCheck size={20} />, roles: ['ADMIN', 'TEACHER'] },
      { path: '/timetable', label: 'Timetable', icon: <Clock size={20} /> },
      { path: '/leaves', label: 'Leave Requests', icon: <FileText size={20} /> },
    ],
  },
  {
    title: 'Calendar',
    items: [
      { path: '/holidays', label: 'Holidays', icon: <CalendarDays size={20} /> },
      { path: '/calendar', label: 'Academic Calendar', icon: <Calendar size={20} /> },
    ],
  },
  {
    title: 'Reports',
    items: [
      { path: '/reports', label: 'Reports', icon: <FileText size={20} />, roles: ['ADMIN', 'TEACHER'] },
    ],
  },
  {
    title: 'System',
    items: [
      { path: '/notifications', label: 'Notifications', icon: <Bell size={20} /> },
      { path: '/settings', label: 'Settings', icon: <Settings size={20} />, roles: ['ADMIN'] },
      { path: '/settings/users', label: 'User Management', icon: <UserCog size={20} />, roles: ['ADMIN'] },
    ],
  },
];

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasRole } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const getInitials = (email: string) => {
    return email.split('@')[0].substring(0, 2).toUpperCase();
  };

  const filterNavItems = (items: NavItem[]) => {
    return items.filter(item => {
      if (!item.roles) return true;
      return hasRole(item.roles);
    });
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <GraduationCap size={32} />
            <span>AttendTrack</span>
          </div>
          <button className="btn btn-ghost btn-icon mobile-only" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navSections.map(section => {
            const filteredItems = filterNavItems(section.items);
            if (filteredItems.length === 0) return null;

            return (
              <div key={section.title} className="nav-section">
                <div className="nav-section-title">{section.title}</div>
                {filteredItems.map(item => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`nav-item ${location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-menu" onClick={() => navigate('/profile')}>
            <div className="user-avatar">{user ? getInitials(user.email) : '?'}</div>
            <div className="user-info">
              <div className="user-name">{user?.email}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="header">
          <div className="header-left">
            <button className="btn btn-ghost btn-icon mobile-only" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <form onSubmit={handleSearch} className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search students, teachers, classes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
          </div>

          <div className="header-right">
            <button className="header-icon-btn" onClick={toggleTheme} title={theme === 'light' ? 'Dark mode' : 'Light mode'}>
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <Link to="/notifications" className="header-icon-btn">
              <Bell size={20} />
              <span className="notification-badge">3</span>
            </Link>
            <button className="header-icon-btn" onClick={handleLogout} title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <div className="page-content">
          {children}
        </div>
      </main>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 199,
          }}
        />
      )}
    </div>
  );
}
