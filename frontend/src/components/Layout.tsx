import { useLocation } from 'react-router-dom'
import { Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/students', label: 'Students' },
    { path: '/attendance', label: 'Attendance' },
    { path: '/disputes', label: 'Disputes' },
    { path: '/preferences', label: 'Preferences' }
  ]

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">SchoolAlert</div>
        <ul className="sidebar-nav">
          {navItems.map(item => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={location.pathname === item.path ? 'active' : ''}
              >
                {item.label}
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