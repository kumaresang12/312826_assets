import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/students', label: 'Students' },
    { path: '/holds', label: 'Holds' },
    { path: '/payments', label: 'Payments' },
    { path: '/documents', label: 'Documents' },
    { path: '/audit', label: 'Audit Logs' },
  ]

  const getPageTitle = () => {
    const path = location.pathname
    if (path.startsWith('/students/') && path !== '/students') return 'Student Details'
    if (path === '/students') return 'Students'
    if (path === '/holds') return 'Holds'
    if (path === '/payments') return 'Payments'
    if (path === '/documents') return 'Documents'
    if (path === '/audit') return 'Audit Logs'
    return 'Student Onboarding'
  }

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">Student Onboarding</h1>
        </div>
        <nav>
          <ul className="nav-menu">
            {navItems.map((item) => (
              <li key={item.path} className="nav-item">
                <Link
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="page-title">{getPageTitle()}</h2>
        </div>
        <div className="page-container">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Layout