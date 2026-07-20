import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/appointment-requests', label: 'Appointment Requests' },
    { path: '/appointments', label: 'Appointments' },
    { path: '/doctor-schedules', label: 'Doctor Schedules' },
    { path: '/book-appointment', label: 'Book Appointment' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">MedScheduler</h1>
        </div>
        <nav className="nav-menu">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <header className="topbar">
          <h2>Medical Appointment System</h2>
        </header>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}