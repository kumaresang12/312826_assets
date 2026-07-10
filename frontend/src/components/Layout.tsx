import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/applications', label: 'Applications' },
    { path: '/documents', label: 'Documents' },
    { path: '/profile', label: 'Profile' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">Loan Portal</div>
        </div>
        <nav>
          <ul className="nav">
            {navLinks.map((link) => (
              <li key={link.path}>
                <a 
                  href={link.path}
                  className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main">
        {children}
      </main>
    </div>
  );
}