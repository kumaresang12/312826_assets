import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/patients', label: 'Patients' },
    { path: '/medications', label: 'Medications' },
    { path: '/administrations', label: 'Administrations' },
    { path: '/lab-results', label: 'Lab Results' },
    { path: '/audit', label: 'Audit' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">
          Hospital Management
        </div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}