import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/patients', label: 'Patients', icon: '👥' },
  { path: '/appointments', label: 'Appointments', icon: '📅' },
  { path: '/medical-records', label: 'Medical Records', icon: '📋' },
  { path: '/providers', label: 'Providers', icon: '⚕️' },
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/patients': 'Patient Registry',
  '/appointments': 'Appointments',
  '/medical-records': 'Medical Records',
  '/providers': 'Healthcare Providers',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'Hospital Management';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>🏥 MedCare HMS</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">{title}</h2>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}