import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  
  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/students', label: 'Students' },
    { path: '/courses', label: 'Courses' },
    { path: '/enrollments', label: 'Enrollments' },
    { path: '/documents', label: 'Documents' }
  ]
  
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Student Platform</div>
        <nav>
          <ul className="nav-list">
            {navItems.map(item => (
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
      </aside>
      
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">Student Onboarding Platform</h1>
        </header>
        
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}