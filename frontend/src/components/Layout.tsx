import { useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { name: 'Patients', path: '/patients' },
    { name: 'Clinical Charting', path: '/observations' },
    { name: 'Medication Orders', path: '/medication-orders' }
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/patients') return 'Patients';
    if (path === '/observations') return 'Clinical Charting';
    if (path === '/medication-orders') return 'Medication Orders';
    return 'EHR System';
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">EHR Clinical System</div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <a
              key={item.path}
              href={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.name}
            </a>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}