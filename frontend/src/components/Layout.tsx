import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/patients', label: 'Patient Registry' },
    { path: '/admissions', label: 'Admission Management' },
    { path: '/clinical-assessments', label: 'Clinical Assessments' },
    { path: '/discharge-plans', label: 'Discharge Planning' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital System</h1>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <Link 
              key={link.path} 
              to={link.path} 
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}