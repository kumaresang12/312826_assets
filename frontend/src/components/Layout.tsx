import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { label: 'Expenses', path: '/expenses' },
    { label: 'Upload', path: '/upload' },
    { label: 'Receipts', path: '/receipts' },
    { label: 'OCR', path: '/ocr' },
    { label: 'Categories', path: '/categories' },
    { label: 'Workspaces', path: '/workspaces' },
    { label: 'Members', path: '/members' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <Link to="/expenses" className="sidebar-brand">
          ExpenseTracker
        </Link>
        <nav>
          <ul className="sidebar-nav">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link 
                  to={item.path}
                  className={location.pathname === item.path ? 'active' : ''}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}