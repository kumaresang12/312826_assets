import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Patient System</h1>
        </div>
        <ul className="sidebar-nav">
          <li className="sidebar-nav-item">
            <Link 
              to="/patients" 
              className={`sidebar-nav-link ${location.pathname === '/patients' ? 'active' : ''}`}
            >
              Patients
            </Link>
          </li>
          <li className="sidebar-nav-item">
            <Link 
              to="/users" 
              className={`sidebar-nav-link ${location.pathname === '/users' ? 'active' : ''}`}
            >
              Users
            </Link>
          </li>
          <li className="sidebar-nav-item">
            <button 
              onClick={handleLogout}
              className="sidebar-nav-link"
              style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }}
            >
              Logout
            </button>
          </li>
        </ul>
      </nav>
      <div className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">Patient Registration System</h1>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}