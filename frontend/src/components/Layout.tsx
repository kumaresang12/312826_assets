import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/lookup', label: 'Student Lookup' },
    { path: '/results', label: 'Results Management' },
    { path: '/upload', label: 'Upload CSV' },
    { path: '/validate', label: 'Validate Data' },
    { path: '/publish', label: 'Publish Results' },
    { path: '/unpublish', label: 'Unpublish Results' },
    { path: '/audit-logs', label: 'Audit Logs' }
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-title">
          Student Results Portal
        </div>
        <ul className="sidebar-nav">
          {navItems.map(item => (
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
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}