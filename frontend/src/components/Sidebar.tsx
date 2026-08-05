import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  Users,
  UserCog,
  Ticket,
  ClipboardList,
  Plus,
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/worklist', label: 'My Worklist', icon: ListTodo },
  { path: '/projects', label: 'Projects', icon: FolderKanban },
  { path: '/users', label: 'Users', icon: Users },
  { path: '/employees', label: 'Employees', icon: UserCog },
  { path: '/tickets', label: 'Tickets', icon: Ticket },
];

export default function Sidebar() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">A</div>
          <span className="sidebar-logo-text">AIRE Worklist</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          <div className="sidebar-section-title">Main Menu</div>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <item.icon />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Quick Actions</div>
          <Link to="/projects/new" className="sidebar-nav-item">
            <Plus />
            <span>Create Project</span>
          </Link>
          <Link to="/tickets/assign" className="sidebar-nav-item">
            <ClipboardList />
            <span>Assign Ticket</span>
          </Link>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div
            className="sidebar-user-avatar"
            style={{ backgroundColor: '#8B5CF6' }}
          >
            MH
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
        <div className="sidebar-copyright">© 2026 Accenture. All rights reserved.</div>
      </div>
    </aside>
  );
}
