import { useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/register', label: 'Register User' },
    { path: '/register/guardian', label: 'Register Guardian' },
    { path: '/users', label: 'Manage Users' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Registration System</h2>
        <nav>
          <ul>
            {navLinks.map((link) => (
              <li key={link.path}>
                <a
                  href={`${BASE}${link.path}`}
                  className={location.pathname === link.path ? 'active' : ''}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}