import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/lists', label: 'Lists' },
    { path: '/test-cases', label: 'Test Cases' },
    { path: '/operations', label: 'Operations' },
  ];

  const getPageTitle = () => {
    if (location.pathname.startsWith('/lists')) return 'Linked Lists';
    if (location.pathname.startsWith('/test-cases')) return 'Test Cases';
    if (location.pathname.startsWith('/operations')) return 'Operations';
    return 'LinkedList Visualizer';
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">LinkedList Visualizer</h1>
        </div>
        <div className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}