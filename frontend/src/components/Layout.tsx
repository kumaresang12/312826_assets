import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="nav">
        <div className="nav-content">
          <h1 className="nav-title">Learning Platform</h1>
          <div className="nav-links">
            <Link 
              to="/courses" 
              className={`nav-link ${location.pathname === '/courses' ? 'active' : ''}`}
            >
              Courses
            </Link>
            <Link 
              to="/enrollments" 
              className={`nav-link ${location.pathname === '/enrollments' ? 'active' : ''}`}
            >
              Enrollments
            </Link>
            <Link 
              to="/wishlist" 
              className={`nav-link ${location.pathname === '/wishlist' ? 'active' : ''}`}
            >
              Wishlist
            </Link>
            <Link 
              to="/messages" 
              className={`nav-link ${location.pathname === '/messages' ? 'active' : ''}`}
            >
              Messages
            </Link>
            <Link 
              to="/users" 
              className={`nav-link ${location.pathname === '/users' ? 'active' : ''}`}
            >
              Users
            </Link>
          </div>
        </div>
      </nav>
      <main className="main">
        {children}
      </main>
    </div>
  );
}