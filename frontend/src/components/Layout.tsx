import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navigation = [
    { name: 'Courses', path: '/courses' },
    { name: 'My Enrollments', path: '/enrollments' },
    { name: 'Onboarding Progress', path: '/onboarding/progress' },
  ]

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2 style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-900)' }}>
            Learning Platform
          </h2>
        </div>
        <div className="sidebar-nav">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.name}
            </Link>
          ))}
        </div>
      </nav>
      <div className="main-content">
        <div className="topbar">
          <h1 className="topbar-title">Student Learning Platform</h1>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Layout