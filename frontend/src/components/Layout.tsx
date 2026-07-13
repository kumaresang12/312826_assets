import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/customers', label: 'Customers' },
    { path: '/loans', label: 'Loans' },
    { path: '/payments', label: 'Payments' },
    { path: '/documents', label: 'Documents' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Lending Platform</div>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <a
              key={link.path}
              href={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}