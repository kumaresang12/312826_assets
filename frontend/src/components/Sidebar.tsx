import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Calculator,
  CreditCard,
  Users,
  ClipboardList,
  CheckCircle,
  XCircle,
  Clock,
  Settings,
  LogOut,
  Building2,
} from 'lucide-react';

interface SidebarProps {
  userType: 'customer' | 'officer';
  currentUser?: {
    name: string;
    email: string;
    role?: string;
  };
}

export function Sidebar({ userType, currentUser }: SidebarProps) {
  const location = useLocation();

  const customerNavItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/applications', icon: FileText, label: 'My Applications' },
    { to: '/apply', icon: Calculator, label: 'Apply for Loan' },
    { to: '/loans', icon: CreditCard, label: 'My Loans' },
  ];

  const officerNavItems = [
    { to: '/officer', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/officer/queue', icon: ClipboardList, label: 'Application Queue' },
    { to: '/officer/approved', icon: CheckCircle, label: 'Approved' },
    { to: '/officer/rejected', icon: XCircle, label: 'Rejected' },
    { to: '/officer/pending', icon: Clock, label: 'Pending Review' },
  ];

  const navItems = userType === 'customer' ? customerNavItems : officerNavItems;

  const isActive = (path: string) => {
    if (path === '/' || path === '/officer') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Building2 size={20} />
          </div>
          <span className="sidebar-logo-text">LoanFlow</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          <div className="sidebar-section-title">
            {userType === 'customer' ? 'Customer Portal' : 'Loan Officer Portal'}
          </div>
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-nav-item ${isActive(item.to) ? 'active' : ''}`}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Switch Portal</div>
          {userType === 'customer' ? (
            <Link to="/officer" className="sidebar-nav-item">
              <Users size={20} />
              Officer Portal
            </Link>
          ) : (
            <Link to="/" className="sidebar-nav-item">
              <Users size={20} />
              Customer Portal
            </Link>
          )}
        </div>
      </nav>

      <div className="sidebar-footer">
        {currentUser && (
          <div className="sidebar-nav-item" style={{ cursor: 'default' }}>
            <div className="avatar">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-gray-400)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser.role || currentUser.email}
              </div>
            </div>
          </div>
        )}
        <Link to="/settings" className="sidebar-nav-item">
          <Settings size={20} />
          Settings
        </Link>
        <button className="sidebar-nav-item" style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}>
          <LogOut size={20} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
