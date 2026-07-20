import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/patients', label: 'Patients' },
    { path: '/medications', label: 'Medications' },
    { path: '/vital-signs', label: 'Vital Signs' }
  ];

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">Hospital Management</div>
        <div>
          {navItems.map(item => (
            <a
              key={item.path}
              href={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}