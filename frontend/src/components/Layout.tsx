import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/customers', label: 'Customers', icon: '👥' },
  { path: '/loan-applications', label: 'Loan Applications', icon: '📋' },
  { path: '/emi-payments', label: 'EMI Payments', icon: '💳' },
];
function getPageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname.startsWith('/customers')) return 'Customers';
  if (pathname.startsWith('/loan-applications')) return 'Loan Applications';
  if (pathname.startsWith('/emi-payments')) return 'EMI Payments';
  return 'Loan Management';
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>💼 LoanHub</h1>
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
          <h2>{getPageTitle(location.pathname)}</h2>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}