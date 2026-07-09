import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/students', label: 'Students' },
    { path: '/documents', label: 'Documents' },
    { path: '/integrations', label: 'Integrations' }
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/students') return 'Students';
    if (path.startsWith('/students/')) return 'Student Details';
    if (path === '/documents') return 'Documents';
    if (path === '/integrations') return 'Integrations';
    return 'Student Onboarding Platform';
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">
          Student Platform
        </div>
        {navItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="main-content">
        <div className="topbar">
          <h1>{getPageTitle()}</h1>
        </div>
        <div className="content">
          {children}
        </div>
      </div>
    </div>
  )
}