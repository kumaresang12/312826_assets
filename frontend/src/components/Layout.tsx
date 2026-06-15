import { NavLink, useLocation } from 'react-router-dom'
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/agents', label: 'Agents', icon: '🤖' },
  { path: '/pipelines', label: 'Pipelines', icon: '🔄' },
  { path: '/executions', label: 'Executions', icon: '▶️' },
  { path: '/data-sources', label: 'Data Sources', icon: '💾' },
  { path: '/analyses', label: 'Analyses', icon: '📈' },
  { path: '/insights', label: 'Insights', icon: '💡' },
  { path: '/workflows', label: 'Workflows', icon: '🔀' },
  { path: '/models', label: 'Models', icon: '🧠' },
  { path: '/events', label: 'Events', icon: '📋' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
]
export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">⚡</div>
            <span>Agent Analytics</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  )
}