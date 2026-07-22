import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/applications', label: 'My Applications' },
    { path: '/loans', label: 'Active Loans' },
    { path: '/payments', label: 'Payment History' },
    { path: '/customers', label: 'All Customers' }
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Loan Portal</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link 
              key={item.path}
              to={item.path} 
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <div>Welcome to Loan Portal</div>
          <Link to="/login" className="btn btn-outline">Logout</Link>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}