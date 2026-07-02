import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navigation = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Students', path: '/students' },
    { name: 'Classes', path: '/classes' },
    { name: 'Attendance', path: '/attendance' },
    { name: 'Bulk Attendance', path: '/bulk' },
    { name: 'Alerts', path: '/alerts' },
    { name: 'Leave Requests', path: '/leave-requests' },
  ]

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1>Attendance Manager</h1>
        {navigation.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}