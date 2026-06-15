import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👥' },
  { path: '/courses', label: 'Courses', icon: '📚' },
  { path: '/attendance', label: 'Attendance', icon: '✅' },
  { path: '/leave-requests', label: 'Leave Requests', icon: '📝' },
  { path: '/reports', label: 'Reports', icon: '📈' },
];
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => location.pathname.startsWith(n.path));
    return item?.label || 'Dashboard';
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>AttendanceMS</h1>
          <span>Student Management System</span>
        </div>
        <nav>
          <ul className="nav-list">
            {navItems.map(item => (
              <li key={item.path} className="nav-item">
                <NavLink
                  to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
export default Layout;