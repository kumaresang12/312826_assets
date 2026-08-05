import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/purchase-requests', label: 'Purchase Requests' },
    { path: '/warehouse-receipts', label: 'Warehouse Receipts' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Inventory ERP</h1>
        </div>
        <nav>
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
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="page-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
          </h2>
        </div>
        <div className="content-area">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;