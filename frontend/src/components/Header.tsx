import { Bell, Search } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  return (
    <header className="header">
      <div>
        <h1 className="header-title">{title}</h1>
        {subtitle && (
          <p className="text-sm text-secondary" style={{ marginTop: '2px' }}>
            {subtitle}
          </p>
        )}
      </div>
      <div className="header-actions">
        {actions}
        <div className="search-bar" style={{ marginRight: '8px' }}>
          <Search className="search-bar-icon" />
          <input
            type="text"
            placeholder="Search..."
            className="form-input"
            style={{ paddingLeft: '40px', width: '200px' }}
          />
        </div>
        <button className="btn btn-ghost" style={{ position: 'relative' }}>
          <Bell size={20} />
          <span
            style={{
              position: 'absolute',
              top: '4px',
              right: '4px',
              width: '8px',
              height: '8px',
              background: 'var(--color-error-500)',
              borderRadius: '50%',
            }}
          />
        </button>
      </div>
    </header>
  );
}
