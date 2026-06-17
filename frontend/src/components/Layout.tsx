import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/patients', label: 'Patients', icon: '🏥' },
  { path: '/beds', label: 'Beds', icon: '🛏️' },
  { path: '/medications', label: 'Medications', icon: '💊' },
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/patients': 'Patient Queue',
  '/beds': 'Bed Management',
  '/medications': 'Medication Orders',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'ER Management';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">ER System</div>
          <div className="sidebar-subtitle">Patient Management</div>
        </div>
        <nav>
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{title}</h1>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}