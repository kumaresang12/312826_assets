import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/customers', label: 'Customers' },
    { path: '/loan-applications', label: 'Applications' },
    { path: '/documents', label: 'Documents' },
    { path: '/support-tickets', label: 'Support' }
  ];

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Loan Portal</h1>
        </div>
        <nav>
          <ul className="nav-list">
            {navItems.map(item => (
              <li key={item.path} className="nav-item">
                <a 
                  href={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}