import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import './App.css';
import {
  getWorklist,
  updateTaskStatus,
  getNavigationData,
  getRecentChats,
  createChat,
} from './api-client';
import type {
  WorklistItemResponse,
  PaginationMeta,
  NavigationDataResponse,
  TaskStatus,
  ChatResponse,
} from './types';

// Icons as inline SVGs
const Icons = {
  search: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
    </svg>
  ),
  dashboard: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/>
      <rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>
    </svg>
  ),
  worklist: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  ),
  marketplace: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z"/><path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9"/>
      <path d="M12 3v6"/>
    </svg>
  ),
  projects: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
    </svg>
  ),
  favorites: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  chat: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  plus: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 5v14M5 12h14"/>
    </svg>
  ),
  chevronDown: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6"/>
    </svg>
  ),
  chevronLeft: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m15 18-6-6 6-6"/>
    </svg>
  ),
  chevronRight: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m9 18 6-6-6-6"/>
    </svg>
  ),
  moreVertical: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
  ),
  filter: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  download: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>
    </svg>
  ),
  refresh: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>
    </svg>
  ),
  check: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  bell: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
    </svg>
  ),
  settings: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  help: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
    </svg>
  ),
  archive: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>
    </svg>
  ),
  sparkle: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
    </svg>
  ),
};

function getStatusClass(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    PENDING: 'status-pending',
    INPUT_REQUIRED: 'status-input-required',
    IN_REVIEW: 'status-in-review',
    APPROVAL: 'status-approval',
    COMPLETED: 'status-completed',
  };
  return map[status] || 'status-pending';
}

function getStatusLabel(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    PENDING: 'Pending',
    INPUT_REQUIRED: 'Input Required',
    IN_REVIEW: 'In Review',
    APPROVAL: 'Approval',
    COMPLETED: 'Completed',
  };
  return map[status] || status;
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

// Sidebar Component
function Sidebar({ navData, recentChats }: { navData: NavigationDataResponse | null; recentChats: ChatResponse[] }) {
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  const handleNewChat = async () => {
    try {
      await createChat({ title: 'New Chat' });
      window.location.reload();
    } catch (e) {
      console.error('Failed to create chat', e);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button className="new-chat-btn" onClick={handleNewChat}>
          {Icons.sparkle}
          <span>New Chat</span>
        </button>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive && location.pathname === '/' ? 'active' : ''}`}>
          {Icons.dashboard}
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          {Icons.worklist}
          <span>Worklist</span>
        </NavLink>
        <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          {Icons.marketplace}
          <span>Marketplace</span>
        </NavLink>
        <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          {Icons.projects}
          <span>Projects</span>
        </NavLink>
        <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          {Icons.favorites}
          <span>Favorites</span>
        </NavLink>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
          <span>Projects</span>
          {Icons.chevronDown}
        </div>
        {projectsOpen && (
          <div className="sidebar-section-content">
            <div className="sidebar-item">
              {Icons.plus}
              <span className="sidebar-item-text">Create Project</span>
            </div>
            {navData?.recent_projects.slice(0, 3).map(project => (
              <div key={project.id} className="sidebar-item">
                {Icons.projects}
                <span className="sidebar-item-text">{project.name.length > 18 ? project.name.slice(0, 18) + '…' : project.name}</span>
                <button className="sidebar-item-menu">{Icons.moreVertical}</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
          <span>Recent Chats</span>
          {Icons.chevronDown}
        </div>
        {chatsOpen && (
          <div className="sidebar-section-content">
            <div className="sidebar-item" onClick={handleNewChat}>
              {Icons.chat}
              <span className="sidebar-item-text">Start new chat</span>
            </div>
            {recentChats.slice(0, 3).map(chat => (
              <div key={chat.id} className="sidebar-item">
                {Icons.chat}
                <span className="sidebar-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                <button className="sidebar-item-menu">{Icons.moreVertical}</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <NavLink to="/archives" className="sidebar-item">
          {Icons.archive}
          <span className="sidebar-item-text">Archives</span>
        </NavLink>
      </div>

      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="user-avatar">
            {navData?.user ? getInitials(navData.user.display_name) : 'MH'}
          </div>
          <div className="user-info">
            <div className="user-name">{navData?.user?.display_name || 'Matthew Hogger'}</div>
            <div className="user-role">{navData?.user?.role || 'Solution Architect'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// Header Component
function Header() {
  return (
    <header className="header">
      <div className="header-logo">REINVENTION.AI</div>
      <div className="header-actions">
        <button className="header-btn">{Icons.bell}</button>
        <button className="header-btn">{Icons.settings}</button>
        <button className="header-btn">{Icons.help}</button>
      </div>
    </header>
  );
}

// Worklist Page
function WorklistPage() {
  const [items, setItems] = useState<WorklistItemResponse[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchData = useCallback(async (page = 1, pageSize = 10, searchTerm = '') => {
    setLoading(true);
    try {
      const result = await getWorklist({ page, page_size: pageSize, search: searchTerm || undefined });
      setItems(result.data);
      setPagination(result.pagination);
    } catch (e) {
      console.error('Failed to fetch worklist', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(1, pagination.page_size, search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchData, pagination.page_size]);

  const handleMarkComplete = async (taskId: string) => {
    setUpdating(taskId);
    try {
      await updateTaskStatus(taskId, { status: 'COMPLETED' });
      setItems(prev => prev.map(item => 
        item.id === taskId ? { ...item, status: 'COMPLETED' as TaskStatus } : item
      ));
    } catch (e) {
      console.error('Failed to update task', e);
    } finally {
      setUpdating(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    fetchData(newPage, pagination.page_size, search);
  };

  const handlePageSizeChange = (newSize: number) => {
    fetchData(1, newSize, search);
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="toolbar">
        <div className="search-input">
          {Icons.search}
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-actions">
          <button className="btn btn-secondary btn-icon">{Icons.filter}</button>
          <button className="btn btn-secondary btn-icon">{Icons.download}</button>
          <button className="btn btn-secondary btn-icon" onClick={() => fetchData(pagination.page, pagination.page_size, search)}>
            {Icons.refresh}
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th><button>Client {Icons.chevronDown}</button></th>
                  <th><button>Project {Icons.chevronDown}</button></th>
                  <th><button>Step {Icons.chevronDown}</button></th>
                  <th><button>Task {Icons.chevronDown}</button></th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td>{item.client.name}</td>
                    <td>{item.project.name}</td>
                    <td>{item.step.name}</td>
                    <td>{item.task.name}</td>
                    <td>
                      {item.status === 'COMPLETED' ? (
                        <span className={`status-pill ${getStatusClass(item.status)}`}>
                          {Icons.check} {getStatusLabel(item.status)}
                        </span>
                      ) : (
                        <button
                          className="status-btn"
                          onClick={() => handleMarkComplete(item.id)}
                          disabled={updating === item.id}
                        >
                          {updating === item.id ? 'Updating...' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="row-action-btn">{Icons.moreVertical}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pagination">
              <div className="pagination-info">
                <span>Showing {startItem}–{endItem} of {pagination.total_items} results</span>
                <div className="pagination-select">
                  <span>Results per page</span>
                  <select
                    value={pagination.page_size}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              <div className="pagination-controls">
                <button
                  className="page-btn"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                >
                  {Icons.chevronLeft}
                </button>
                {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    className={`page-btn ${page === pagination.page ? 'active' : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="page-btn"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                >
                  {Icons.chevronRight}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// Placeholder pages
function DashboardPage() {
  return (
    <div className="page-header">
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Welcome back! Here's an overview of your work.</p>
    </div>
  );
}

function MarketplacePage() {
  return (
    <div className="page-header">
      <h1 className="page-title">Marketplace</h1>
      <p className="page-subtitle">Browse templates, solutions, and accelerators.</p>
    </div>
  );
}

function ProjectsPage() {
  return (
    <div className="page-header">
      <h1 className="page-title">Projects</h1>
      <p className="page-subtitle">Manage your projects across all clients.</p>
    </div>
  );
}

function FavoritesPage() {
  return (
    <div className="page-header">
      <h1 className="page-title">Favorites</h1>
      <p className="page-subtitle">Your favorite projects for quick access.</p>
    </div>
  );
}

function ArchivesPage() {
  return (
    <div className="page-header">
      <h1 className="page-title">Archives</h1>
      <p className="page-subtitle">View archived conversations.</p>
    </div>
  );
}

// Main App Component
function AppContent() {
  const [navData, setNavData] = useState<NavigationDataResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);

  useEffect(() => {
    getNavigationData().then(setNavData).catch(console.error);
    getRecentChats(5).then(res => setRecentChats(res.data)).catch(console.error);
  }, []);

  return (
    <div className="app-layout">
      <Sidebar navData={navData} recentChats={recentChats} />
      <div className="main-content">
        <Header />
        <main className="page-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/worklist" element={<WorklistPage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/archives" element={<ArchivesPage />} />
          </Routes>
        </main>
        <footer className="footer">
          © 2026 Accenture. All rights reserved.
        </footer>
      </div>
      <button className="ai-chat-btn" title="AI Chat">
        {Icons.sparkle}
      </button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;