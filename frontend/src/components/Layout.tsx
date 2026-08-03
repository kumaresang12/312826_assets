import { useLocation } from 'react-router-dom';
import { NavLink } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>💱 Currency Converter</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>🔄</span>
                Converter
              </NavLink>
            </li>
            <li>
              <NavLink to="/conversions" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>📊</span>
                History
              </NavLink>
            </li>
            <li>
              <NavLink to="/rates" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>💹</span>
                Rates
              </NavLink>
            </li>
            <li>
              <NavLink to="/currencies" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>🌍</span>
                Currencies
              </NavLink>
            </li>
            <li>
              <NavLink to="/favorites" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>⭐</span>
                Favorites
              </NavLink>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main">
        {children}
      </main>
    </div>
  );
}

export default Layout;