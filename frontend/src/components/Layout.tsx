import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navLinks = [
    { path: '/applications', label: 'Applications' },
    { path: '/credit-reports', label: 'Credit Reports' },
    { path: '/documents', label: 'Documents' },
    { path: '/payments', label: 'Payments' },
    { path: '/autopay', label: 'Autopay' }
  ]

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Loan Manager</h1>
        </div>
        <ul className="nav-links">
          {navLinks.map(link => (
            <li key={link.path}>
              <Link 
                to={link.path} 
                className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout