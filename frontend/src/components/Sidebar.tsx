import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquarePlus,
  LayoutDashboard,
  ListTodo,
  Store,
  FolderKanban,
  Star,
  PlusCircle,
  Archive,
} from 'lucide-react';

interface SidebarProps {
  userName?: string;
  userRole?: string;
}

export default function Sidebar({ userName = 'Matthew Hogger', userRole = 'Solution Architect' }: SidebarProps) {
  const location = useLocation();
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  
  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };
  
  const navItems = [
    { path: '/new-chat', icon: MessageSquarePlus, label: 'New Chat' },
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/worklist', icon: ListTodo, label: 'Worklist' },
    { path: '/marketplace', icon: Store, label: 'Marketplace' },
    { path: '/projects', icon: FolderKanban, label: 'Projects' },
    { path: '/favorites', icon: Star, label: 'Favorites' },
  ];
  
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">AI</div>
          <span className="sidebar-logo-text">AIRE Worklist</span>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        <div className="sidebar-section">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <item.icon />
              <span>{item.label}</span>
            </Link>
          ))}
          
          <Link to="/projects/new" className="sidebar-nav-item">
            <PlusCircle />
            <span>Create Project</span>
          </Link>
        </div>
        
        <div className="sidebar-section">
          <div className="sidebar-section-title">Recent Chats</div>
          <Link to="/new-chat" className="sidebar-nav-item">
            <MessageSquarePlus />
            <span>Start new chat</span>
          </Link>
          <Link to="/archives" className="sidebar-nav-item">
            <Archive />
            <span>Archives</span>
          </Link>
        </div>
      </nav>
      
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">{getInitials(userName)}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{userName}</div>
            <div className="sidebar-user-role">{userRole}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
