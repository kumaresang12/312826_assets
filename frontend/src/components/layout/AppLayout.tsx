import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  FileText,
  Calendar,
  Clock,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
  Bell,
  School,
  UserCircle,
} from 'lucide-react';

const navSections = [
  {
    title: 'Main',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} />, roles: ['admin', 'teacher', 'student', 'parent'] },
    ],
  },
  {
    title: 'Management',
    items: [
      { label: 'Students', path: '/students', icon: <GraduationCap size={20} />, roles: ['admin', 'teacher'] },
      { label: 'Teachers', path: '/teachers', icon: <Users size={20} />, roles: ['admin'] },
      { label: 'Classes', path: '/classes', icon: <School size={20} />, roles: ['admin'] },
      { label: 'Subjects', path: '/subjects', icon: <BookOpen size={20} />, roles: ['admin'] },
    ],
  },
  {
    title: 'Attendance',
    items: [
      { label: 'Take Attendance', path: '/attendance/take', icon: <CalendarCheck size={20} />, roles: ['teacher'] },
      { label: 'Attendance History', path: '/attendance/history', icon: <Clock size={20} />, roles: ['admin', 'teacher'] },
      { label: 'My Attendance', path: '/attendance/student', icon: <CalendarCheck size={20} />, roles: ['student'] },
    ],
  },
  {
    title: 'Leave',
    items: [
      { label: 'Leave Requests', path: '/leave', icon: <FileText size={20} />, roles: ['admin', 'teacher', 'student', 'parent'] },
      { label: 'Apply for Leave', path: '/leave/apply', icon: <FileText size={20} />, roles: ['student', 'parent'] },
      { label: 'Pending Approvals', path: '/leave/pending', icon: <FileText size={20} />, roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'Schedule',
    items: [
      { label: 'Holidays', path: '/holidays', icon: <Calendar size={20} />, roles: ['admin', 'teacher', 'student', 'parent'] },
      { label: 'Timetable', path: '/timetable', icon: <Clock size={20} />, roles: ['admin', 'teacher', 'student', 'parent'] },
    ],
  },
  {
    title: 'Reports',
    items: [
      { label: 'Reports', path: '/reports', icon: <BarChart3 size={20} />, roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'Settings',
    items: [
      { label: 'Settings', path: '/settings', icon: <Settings size={20} />, roles: ['admin', 'teacher', 'student', 'parent'] },
    ],
  },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const filteredSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => 
        !item.roles || (user && item.roles.includes(user.role))
      ),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SA</div>
          <div className="sidebar-title">
            Student Attendance
            <span>Tracking System</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {filteredSections.map((section) => (
            <div key={section.title} className="nav-section">
              <div className="nav-section-title">{section.title}</div>
              {section.items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-item ${location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? 'active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="header">
          <div className="header-left">
            <h1 className="header-title">
              {getPageTitle(location.pathname)}
            </h1>
          </div>

          <div className="header-right">
            <button className="btn btn-ghost btn-icon">
              <Bell size={20} />
            </button>

            <div className="dropdown" style={{ position: 'relative' }}>
              <div
                className="header-user"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <div className="header-avatar">
                  {user ? getInitials(user.name) : '?'}
                </div>
                <div className="header-user-info">
                  <div className="header-user-name">{user?.name || 'User'}</div>
                  <div className="header-user-role">{user?.role || 'Unknown'}</div>
                </div>
                <ChevronDown size={16} />
              </div>

              {showUserMenu && (
                <div className="dropdown-menu" style={{ top: '100%', right: 0 }}>
                  <Link
                    to="/settings/profile"
                    className="dropdown-item"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <UserCircle size={16} />
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    className="dropdown-item"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <Settings size={16} />
                    Settings
                  </Link>
                  <button
                    className="dropdown-item danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function getPageTitle(pathname: string): string {
  const titles: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/students': 'Students',
    '/students/new': 'Add Student',
    '/teachers': 'Teachers',
    '/teachers/new': 'Add Teacher',
    '/classes': 'Classes',
    '/classes/new': 'Add Class',
    '/subjects': 'Subjects',
    '/subjects/new': 'Add Subject',
    '/attendance': 'Attendance',
    '/attendance/take': 'Take Attendance',
    '/attendance/history': 'Attendance History',
    '/attendance/student': 'My Attendance',
    '/leave': 'Leave Requests',
    '/leave/apply': 'Apply for Leave',
    '/leave/pending': 'Pending Approvals',
    '/holidays': 'Holidays',
    '/holidays/manage': 'Manage Holidays',
    '/timetable': 'Timetable',
    '/timetable/manage': 'Manage Timetable',
    '/reports': 'Reports',
    '/settings': 'Settings',
    '/settings/profile': 'Profile Settings',
    '/settings/password': 'Change Password',
  };

  if (titles[pathname]) {
    return titles[pathname];
  }

  for (const [path, title] of Object.entries(titles)) {
    if (pathname.startsWith(path)) {
      return title;
    }
  }

  return 'Student Attendance System';
}
