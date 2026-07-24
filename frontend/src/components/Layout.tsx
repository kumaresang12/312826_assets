import { useLocation } from 'react-router-dom'
import { Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/employees', label: 'Employees' },
    { path: '/training-courses', label: 'Training Courses' },
    { path: '/assignments', label: 'Assignments' },
    { path: '/assignment-rules', label: 'Assignment Rules' }
  ]

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">Compliance Training</div>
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
      <div className="main-content">
        <header className="topbar">
          <h1>Compliance Training Automation</h1>
        </header>
        <main className="page">
          {children}
        </main>
      </div>
    </div>
  )
}