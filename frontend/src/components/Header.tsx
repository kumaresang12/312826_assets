/**
 * Page Header component
 */
import { Search, Bell, User } from "lucide-react";

interface HeaderProps {
  title: string;
  actions?: React.ReactNode;
}

export default function Header({ title, actions }: HeaderProps) {
  return (
    <header className="header">
      <h1 className="header-title">{title}</h1>
      <div className="header-actions">
        <div className="search-bar">
          <Search className="search-bar-icon" size={16} />
          <input type="text" placeholder="Search..." className="form-input" />
        </div>
        {actions}
        <button className="btn btn-icon btn-ghost">
          <Bell size={20} />
        </button>
        <button className="btn btn-icon btn-ghost">
          <User size={20} />
        </button>
      </div>
    </header>
  );
}
