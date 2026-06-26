import { useLocation, Link } from 'react-router-dom'

interface Props {
  children: React.ReactNode;
}

export default function Layout({ children }: Props) {
  const location = useLocation()

  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Students', path: '/students' },
    { label: 'Programs', path: '/programs' },
    { label: 'Courses', path: '/courses' },
    { label: 'Registrations', path: '/registrations' },
    { label: 'Documents', path: '/documents' },
  ]

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Student Portal</h1>
        <nav>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}