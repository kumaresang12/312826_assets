import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/worklist', label: 'Worklist' },
    { path: '/marketplace', label: 'Marketplace' },
    { path: '/projects', label: 'Projects' },
    { path: '/favorites', label: 'Favorites' },
  ];
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside style={{ width: 240, background: '#fff', borderRight: '1px solid #DFE7E8', padding: '20px 16px' }}>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {navItems.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                padding: '10px 12px',
                background: location.pathname === item.path ? '#F3F5F7' : 'transparent',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 15,
                color: location.pathname === item.path ? '#1D163D' : '#75787A'
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <main style={{ flex: 1, overflow: 'auto' }}>{children}</main>
    </div>
  );
};
export default Layout;