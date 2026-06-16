import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/patients/')) return 'Patient Details';
    if (path.startsWith('/claims/')) return 'Claim Details';
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/patients') return 'Patients';
    if (path === '/claims') return 'Claims';
    if (path === '/payments') return 'Payments';
    if (path === '/denials') return 'Denials';
    if (path === '/audit-logs') return 'Audit Logs';
    return 'Healthcare Billing';
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">⚕️</div>
            <span>MedBill Pro</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📊</span> Dashboard
          </NavLink>
          <NavLink to="/patients" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">👥</span> Patients
          </NavLink>
          <NavLink to="/claims" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📋</span> Claims
          </NavLink>
          <NavLink to="/payments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">💳</span> Payments
          </NavLink>
          <NavLink to="/denials" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">⚠️</span> Denials
          </NavLink>
          <NavLink to="/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📜</span> Audit Logs
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}