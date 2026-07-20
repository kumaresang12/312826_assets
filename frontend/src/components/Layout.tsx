import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  
  const navigation = [
    { name: 'Dashboard', href: '/dashboard' },
    { name: 'Patients', href: '/patients' },
    { name: 'Appointments', href: '/appointments' },
    { name: 'Medical Records', href: '/medical-records' },
    { name: 'Providers', href: '/providers' },
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path.startsWith('/patients')) return 'Patients';
    if (path.startsWith('/appointments')) return 'Appointments';
    if (path.startsWith('/medical-records')) return 'Medical Records';
    if (path.startsWith('/providers')) return 'Providers';
    return 'Hospital Operations';
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-logo">
          <h1>Hospital Ops</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            {navigation.map((item) => (
              <li key={item.name}>
                <Link
                  to={item.href}
                  className={location.pathname === item.href ? 'active' : ''}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>{getPageTitle()}</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}