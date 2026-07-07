import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/users', label: 'Users' },
    { path: '/settings', label: 'Settings' },
    { path: '/reports', label: 'Reports' },
  ];

  const getPageTitle = () => {
    const item = navItems.find(item => item.path === location.pathname);
    return item?.label || 'Enterprise Module';
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Enterprise Module</div>
        </div>
        <nav>
          <ul className="sidebar-nav">
            {navItems.map(item => (
              <li key={item.path}>
                <a 
                  href={item.path} 
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <div className="topbar">
          <h1 className="page-title">{getPageTitle()}</h1>
        </div>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  );
}