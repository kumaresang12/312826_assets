import { Link, useLocation } from 'react-router-dom';
import {
  FileText,
  Users,
  LayoutDashboard,
  BarChart2,
  Settings,
} from 'lucide-react';

export default function ServiceDeskNav() {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/requests') {
      return location.pathname === '/requests' || 
             location.pathname.startsWith('/requests/') ||
             location.pathname === '/raise-request';
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };
  
  const navItems = [
    { path: '/requests', icon: FileText, label: 'Requests' },
    { path: '/employees', icon: Users, label: 'Employees' },
    { path: '/job-dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/reports', icon: BarChart2, label: 'Reports' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];
  
  return (
    <nav className="secondary-nav">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={`secondary-nav-item ${isActive(item.path) ? 'active' : ''}`}
        >
          <item.icon />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
