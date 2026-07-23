import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  Calendar,
  CalendarDays,
  FileText,
  Bell,
  Settings,
  UserCircle,
  School,
  BookOpenCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles?: ('admin' | 'teacher' | 'student' | 'parent')[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        icon: <LayoutDashboard size={20} />,
      },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        label: 'Students',
        path: '/students',
        icon: <GraduationCap size={20} />,
        roles: ['admin', 'teacher'],
      },
      {
        label: 'Teachers',
        path: '/teachers',
        icon: <Users size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Classes',
        path: '/classes',
        icon: <School size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Subjects',
        path: '/subjects',
        icon: <BookOpen size={20} />,
        roles: ['admin'],
      },
    ],
  },
  {
    title: 'Attendance',
    items: [
      {
        label: 'Take Attendance',
        path: '/attendance/take',
        icon: <ClipboardCheck size={20} />,
        roles: ['teacher'],
      },
      {
        label: 'Attendance Records',
        path: '/attendance',
        icon: <BookOpenCheck size={20} />,
        roles: ['admin', 'teacher'],
      },
      {
        label: 'Attendance History',
        path: '/attendance/history',
        icon: <FileText size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    title: 'Schedule',
    items: [
      {
        label: 'Timetable',
        path: '/timetable',
        icon: <Calendar size={20} />,
      },
      {
        label: 'Holidays',
        path: '/holidays',
        icon: <CalendarDays size={20} />,
        roles: ['admin'],
      },
    ],
  },
  {
    title: 'Leaves',
    items: [
      {
        label: 'Leave Requests',
        path: '/leaves',
        icon: <FileText size={20} />,
      },
      {
        label: 'Apply for Leave',
        path: '/leaves/apply',
        icon: <FileText size={20} />,
        roles: ['student', 'parent'],
      },
    ],
  },
  {
    title: 'Reports & Settings',
    items: [
      {
        label: 'Reports',
        path: '/reports',
        icon: <FileText size={20} />,
        roles: ['admin', 'teacher'],
      },
      {
        label: 'Notifications',
        path: '/notifications',
        icon: <Bell size={20} />,
      },
      {
        label: 'Settings',
        path: '/settings',
        icon: <Settings size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Profile',
        path: '/profile',
        icon: <UserCircle size={20} />,
      },
    ],
  },
];

export default function Sidebar() {
  const location = useLocation();
  const { user } = useAuth();

  const canAccess = (item: NavItem): boolean => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  };

  const isActive = (path: string): boolean => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <GraduationCap size={20} />
          </div>
          <span>AttendTrack</span>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        {navSections.map((section) => {
          const visibleItems = section.items.filter(canAccess);
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title} className="sidebar-section">
              <div className="sidebar-section-title">{section.title}</div>
              {visibleItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`sidebar-link ${isActive(item.path) ? 'active' : ''}`}
                >
                  <span className="sidebar-link-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
