import { useLocation } from 'react-router-dom'
import { Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navLinks = [
    { to: '/farmers', label: 'Farmers' },
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/orders', label: 'Orders' }
  ]

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">AgriMarket</div>
        <nav>
          <ul className="sidebar-nav">
            {navLinks.map((link) => (
              <li key={link.to}>
                <Link 
                  to={link.to}
                  className={location.pathname === link.to ? 'active' : ''}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout