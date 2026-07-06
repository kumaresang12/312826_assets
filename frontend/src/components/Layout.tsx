import { useLocation, Link, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-brand">
          AJU Student Portal
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link 
                to="/dashboard" 
                className={isActive('/dashboard') ? 'active' : ''}
              >
                Dashboard
              </Link>
            </li>
            <li>
              <Link 
                to="/courses" 
                className={isActive('/courses') ? 'active' : ''}
              >
                Courses
              </Link>
            </li>
            <li>
              <Link 
                to="/enrollments" 
                className={isActive('/enrollments') ? 'active' : ''}
              >
                Enrollments
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      
      <div className="main-content">
        <div className="topbar">
          <h1>Student Registration System</h1>
          <div className="flex gap-2">
            <button className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}