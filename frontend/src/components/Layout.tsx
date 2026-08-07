import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/travel-requests', label: 'Travel Requests', icon: '✈️' },
    { path: '/approvals', label: 'Approvals', icon: '✅' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">TravelHub</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink key={link.path} to={link.path} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}