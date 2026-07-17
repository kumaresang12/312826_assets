import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useSearchParams } from 'react-router-dom';
import './App.css';
import type { WorklistTaskItem, RecentChatItem, UserProfileResponse, TaskStatus } from './types';
import { getWorklistTasks, updateTaskStatus, getRecentChats, getCurrentUser } from './api-client';

// Icons as inline SVGs for search
const SearchIcon = () => (
  <svg className="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="7" cy="7" r="5" stroke="#75787A" strokeWidth="1.5"/>
    <path d="M11 11L14 14" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const ChevronIcon = ({ direction = 'down' }: { direction?: 'up' | 'down' | 'left' | 'right' }) => {
  const rotations = { up: 180, down: 0, left: 90, right: -90 };
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: `rotate(${rotations[direction]}deg)` }}>
      <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M2 6L5 9L11 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// Header Component
function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img src="/icons/group-2061.svg" alt="Logo" style={{ width: 24, height: 24 }} />
        <span style={{ fontSize: 15, fontWeight: 500, color: '#1D163D', marginLeft: 8 }}>REINVENTION.AI</span>
      </div>
      <div className="header-actions">
        <button className="header-btn" aria-label="Search">
          <img src="/icons/svg-21.svg" alt="" />
        </button>
        <button className="header-btn" aria-label="Settings">
          <img src="/icons/svg-22.svg" alt="" />
        </button>
        <button className="header-btn" aria-label="Notifications" style={{ position: 'relative' }}>
          <img src="/icons/svg-23.svg" alt="" />
          <span style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, backgroundColor: 'var(--color-surface)', borderRadius: '50%' }} />
        </button>
      </div>
    </header>
  );
}

// Sidebar Component
function Sidebar({ user, recentChats }: { user: UserProfileResponse | null; recentChats: RecentChatItem[] }) {
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-top">
          <button className="new-chat-btn">
            <div className="nav-icon">
              <img src="/icons/svg-39.svg" alt="" style={{ width: 34, height: 34, borderRadius: '50%' }} />
            </div>
            <span>New Chat</span>
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon">
              <img src="/icons/svg-72.svg" alt="" />
            </div>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon">
              <img src="/icons/svg-25.svg" alt="" />
            </div>
            <span>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon">
              <img src="/icons/svg-74.svg" alt="" />
            </div>
            <span>Marketplace</span>
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon">
              <img src="/icons/svg-75.svg" alt="" />
            </div>
            <span>Projects</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon">
              <img src="/icons/svg-76.svg" alt="" />
            </div>
            <span>Favorites</span>
          </NavLink>
        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
            <span>Projects</span>
            <ChevronIcon direction={projectsOpen ? 'down' : 'right'} />
          </button>
          {projectsOpen && (
            <div className="section-items">
              <button className="section-item">
                <img src="/icons/svg-78.svg" alt="" />
                <span className="section-item-text">Create Project</span>
              </button>
              <a href="#" className="section-item">
                <img src="/icons/svg-79.svg" alt="" />
                <span className="section-item-text">Technology Rein…</span>
              </a>
              <a href="#" className="section-item">
                <img src="/icons/svg-34.svg" alt="" />
                <span className="section-item-text">Technology Reinve…</span>
              </a>
            </div>
          )}
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
            <span>Recent Chats</span>
            <ChevronIcon direction={chatsOpen ? 'down' : 'right'} />
          </button>
          {chatsOpen && (
            <div className="section-items">
              <button className="section-item">
                <img src="/icons/svg-39.svg" alt="" />
                <span className="section-item-text">Start new chat</span>
              </button>
              {recentChats.map((chat) => (
                <a key={chat.id} href="#" className="section-item">
                  <img src="/icons/svg-40.svg" alt="" />
                  <span className="section-item-text">{chat.truncated_name}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <a href="#" className="section-item">
            <img src="/icons/svg-44.svg" alt="" />
            <span className="section-item-text">Archives</span>
          </a>
        </div>
      </div>

      {user && (
        <div className="sidebar-user">
          <div className="user-avatar">
            {user.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.role}</div>
          </div>
        </div>
      )}
    </aside>
  );
}

// Task Status helpers
function getStatusColor(status: TaskStatus): string {
  const colors: Record<TaskStatus, string> = {
    pending: 'var(--status-pending)',
    in_progress: 'var(--status-in-progress)',
    approval: 'var(--status-approval)',
    input_required: 'var(--status-input-required)',
    completed: 'var(--status-completed)',
  };
  return colors[status];
}

function getStatusClass(status: TaskStatus): string {
  return status.replace('_', '-');
}

function getTaskDisplayName(taskName: string): string {
  if (taskName === 'Review' || taskName === 'Approval' || taskName === 'Input Required') {
    return taskName;
  }
  return taskName;
}

// Worklist Page Component
function WorklistPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<WorklistTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const search = searchParams.get('search') || '';

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getWorklistTasks({ page, page_size: pageSize, search: search || undefined });
      setTasks(response.data);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleSearch = (value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set('search', value);
    } else {
      params.delete('search');
    }
    params.set('page', '1');
    setSearchParams(params);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(newPage));
    setSearchParams(params);
  };

  const handlePageSizeChange = (newSize: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page_size', String(newSize));
    params.set('page', '1');
    setSearchParams(params);
  };

  const handleMarkComplete = async (task: WorklistTaskItem) => {
    try {
      await updateTaskStatus(task.task.id, { status: 'completed' });
      fetchTasks();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="search-bar">
        <div className="search-input-wrapper">
          <SearchIcon />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" aria-label="Filter">
          <img src="/icons/svg-38.svg" alt="" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active" aria-label="List view">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4H14M2 8H14M2 12H14" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="view-divider" />
          <button className="view-toggle-btn" aria-label="Grid view">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="5" height="5" rx="1" stroke="#75787A" strokeWidth="1.5"/>
              <rect x="9" y="2" width="5" height="5" rx="1" stroke="#75787A" strokeWidth="1.5"/>
              <rect x="2" y="9" width="5" height="5" rx="1" stroke="#75787A" strokeWidth="1.5"/>
              <rect x="9" y="9" width="5" height="5" rx="1" stroke="#75787A" strokeWidth="1.5"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-text">Try adjusting your search or filters</div>
          </div>
        ) : (
          <table className="table">
            <thead className="table-header">
              <tr>
                <th style={{ width: '20%' }}>
                  Client
                  <span className="sort-icon"><ChevronIcon /></span>
                </th>
                <th style={{ width: '20%' }}>
                  Project
                  <span className="sort-icon"><ChevronIcon /></span>
                </th>
                <th style={{ width: '17%' }}>
                  Step
                  <span className="sort-icon"><ChevronIcon /></span>
                </th>
                <th style={{ width: '17%' }}>
                  Task
                  <span className="sort-icon"><ChevronIcon /></span>
                </th>
                <th style={{ width: '13%' }}>Status</th>
                <th style={{ width: '13%' }}></th>
              </tr>
            </thead>
            <tbody className="table-body">
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client.name}</td>
                  <td className="cell-secondary">{task.project.name}</td>
                  <td className="cell-secondary">{task.step.name}</td>
                  <td>
                    <div className="task-cell">
                      <span
                        className={`task-indicator ${getStatusClass(task.status)}`}
                        style={{ backgroundColor: getStatusColor(task.status) }}
                      />
                      <span>{getTaskDisplayName(task.task.name)}</span>
                    </div>
                  </td>
                  <td>
                    {task.status === 'completed' ? (
                      <span className="status-btn completed">
                        Completed
                        <CheckIcon />
                      </span>
                    ) : task.can_complete ? (
                      <button
                        className="status-btn mark-complete"
                        onClick={() => handleMarkComplete(task)}
                      >
                        Mark as Completed
                      </button>
                    ) : (
                      <span className="status-btn completed">
                        Completed
                        <CheckIcon />
                      </span>
                    )}
                  </td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="pagination-container">
        <div className="pagination-info">
          <span>Showing {startIndex}–{endIndex} of {totalItems} results</span>
          <div className="results-per-page">
            <span>Results per page</span>
            <select
              className="results-select"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="page-btn"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronIcon direction="left" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              className={`page-btn ${p === page ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>

      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}

// Placeholder pages
function DashboardPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and projects</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <div className="empty-state-text">Dashboard features are under development</div>
      </div>
    </div>
  );
}

function MarketplacePage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Browse templates and accelerators</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <div className="empty-state-text">Marketplace features are under development</div>
      </div>
    </div>
  );
}

function ProjectsPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Manage your projects</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <div className="empty-state-text">Projects features are under development</div>
      </div>
    </div>
  );
}

function FavoritesPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorite projects</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <div className="empty-state-text">Favorites features are under development</div>
      </div>
    </div>
  );
}

// Main App Component
function AppContent() {
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [recentChats, setRecentChats] = useState<RecentChatItem[]>([]);

  useEffect(() => {
    getCurrentUser().then(setUser).catch(console.error);
    getRecentChats(5).then((res) => setRecentChats(res.chats)).catch(console.error);
  }, []);

  return (
    <div className="app-layout">
      <Header />
      <Sidebar user={user} recentChats={recentChats} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;