import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital Management</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <a href="/doctors" className={`sidebar-link ${location.pathname === '/doctors' ? 'active' : ''}`}>
                Doctors
              </a>
            </li>
            <li>
              <a href="/schedules" className={`sidebar-link ${location.pathname === '/schedules' ? 'active' : ''}`}>
                Schedules
              </a>
            </li>
            <li>
              <a href="/billing" className={`sidebar-link ${location.pathname === '/billing' ? 'active' : ''}`}>
                Billing
              </a>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout