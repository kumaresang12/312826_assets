import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import './App.css';
import {
  getWorklist,
  completeTask,
  getChats,
  getUserProfile,
  createChat,
} from './api-client';
import type {
  TaskResponse,
  WorklistPaginatedResponse,
  ChatResponse,
  UserProfileResponse,
  TaskStatus,
} from './types';

// Status pill component
function StatusPill({ status }: { status: TaskStatus }) {
  const statusClass = status.toLowerCase().replace(' ', '-');
  return <span className={`status-pill ${statusClass}`}>{status}</span>;
}

// Sidebar component
function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [user, setUser] = useState<UserProfileResponse | null>(null);

  useEffect(() => {
    getChats({ limit: 5 }).then((res) => setChats(res.items)).catch(console.error);
    getUserProfile().then(setUser).catch(console.error);
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await createChat({ title: 'New Chat' });
      setChats((prev) => [chat, ...prev.slice(0, 4)]);
      navigate(`/chat/${chat.id}`);
    } catch (err) {
      console.error('Failed to create chat:', err);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <img src="/icons/svg-8.svg" alt="Logo" style={{ filter: 'brightness(0) invert(1)' }} />
          <span>AIRE</span>
        </div>
        <button className="new-chat-btn" onClick={handleNewChat}>
          <img src="/icons/svg-3.svg" alt="" style={{ width: 16, height: 16, filter: 'brightness(0) invert(1)' }} />
          New Chat
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive && location.pathname === '/' ? 'active' : ''}`}>
            <img src="/icons/svg-19.svg" alt="" />
            Dashboard
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-20.svg" alt="" />
            Worklist
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-21.svg" alt="" />
            Marketplace
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-22.svg" alt="" />
            Projects
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-23.svg" alt="" />
            Favorites
          </NavLink>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Projects</div>
          <NavLink to="/projects/new" className="nav-item">
            <img src="/icons/svg-3.svg" alt="" />
            Create Project
          </NavLink>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Recent Chats</div>
          {chats.map((chat) => (
            <NavLink
              key={chat.id}
              to={`/chat/${chat.id}`}
              className={({ isActive }) => `nav-item chat-item ${isActive ? 'active' : ''}`}
            >
              <img src="/icons/svg-24.svg" alt="" />
              <span className="chat-item-title">{chat.title}</span>
            </NavLink>
          ))}
          <button className="nav-item" onClick={handleNewChat}>
            <img src="/icons/svg-3.svg" alt="" />
            Start new chat
          </button>
          <NavLink to="/archives" className="nav-item">
            <img src="/icons/svg-25.svg" alt="" />
            Archives
          </NavLink>
        </div>
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div className="user-profile">
            <div className="user-avatar">{getInitials(user.name)}</div>
            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.role}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

// Worklist Page
function WorklistPage() {
  const [data, setData] = useState<WorklistPaginatedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [completing, setCompleting] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getWorklist({
        search: search || undefined,
        page,
        page_size: pageSize,
        sort_by: sortBy,
        order,
      });
      setData(result);
    } catch (err) {
      console.error('Failed to fetch worklist:', err);
    } finally {
      setLoading(false);
    }
  }, [search, page, pageSize, sortBy, order]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      setPage(1);
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
  };

  const handleComplete = async (task: TaskResponse) => {
    if (task.status === 'Completed') return;
    setCompleting(task.id);
    try {
      await completeTask(task.id);
      fetchData();
    } catch (err) {
      console.error('Failed to complete task:', err);
    } finally {
      setCompleting(null);
    }
  };

  const renderPagination = () => {
    if (!data) return null;
    const { pagination } = data;
    const start = (pagination.page - 1) * pagination.page_size + 1;
    const end = Math.min(pagination.page * pagination.page_size, pagination.total_items);

    const pages: number[] = [];
    for (let i = 1; i <= pagination.total_pages; i++) {
      pages.push(i);
    }

    return (
      <div className="pagination">
        <div className="pagination-info">
          <span>Showing {start}–{end} of {pagination.total_items} results</span>
          <span>Results per page</span>
          <select
            className="pagination-select"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="pagination-pages">
          <button
            className="pagination-btn"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            ←
          </button>
          {pages.map((p) => (
            <button
              key={p}
              className={`pagination-btn ${p === page ? 'active' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
            disabled={page === pagination.total_pages}
          >
            →
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="search-filters">
        <div className="search-input-wrapper">
          <img src="/icons/svg.svg" alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src="/icons/svg-26.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src="/icons/svg-1.svg" alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <button className="view-toggle-btn">
            <img src="/icons/svg-2.svg" alt="Grid" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-description">
              {search ? 'Try adjusting your search criteria' : 'No tasks assigned to you yet'}
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleSort('client')}>
                    Client {sortBy === 'client' && (order === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="sortable" onClick={() => handleSort('project')}>
                    Project {sortBy === 'project' && (order === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="sortable" onClick={() => handleSort('step')}>
                    Step {sortBy === 'step' && (order === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="sortable" onClick={() => handleSort('task')}>
                    Task {sortBy === 'task' && (order === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="sortable" onClick={() => handleSort('status')}>
                    Status {sortBy === 'status' && (order === 'asc' ? '↑' : '↓')}
                  </th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((task) => (
                  <tr key={task.id}>
                    <td>{task.client_name}</td>
                    <td>{task.project_name}</td>
                    <td>{task.step}</td>
                    <td>{task.title}</td>
                    <td>
                      <StatusPill status={task.status} />
                    </td>
                    <td>
                      {task.status === 'Completed' ? (
                        <span className="completed-badge">
                          <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          Completed
                        </span>
                      ) : (
                        <button
                          className="action-btn primary"
                          onClick={() => handleComplete(task)}
                          disabled={completing === task.id}
                        >
                          {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {renderPagination()}
          </>
        )}
      </div>
    </div>
  );
}

// Placeholder pages
function DashboardPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's an overview of your work.</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Dashboard</div>
        <div className="empty-state-description">Dashboard content coming soon</div>
      </div>
    </div>
  );
}

function MarketplacePage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Discover templates, integrations, and AI starters</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Marketplace</div>
        <div className="empty-state-description">Browse marketplace items</div>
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
        <div className="empty-state-title">Projects</div>
        <div className="empty-state-description">View and manage projects</div>
      </div>
    </div>
  );
}

function FavoritesPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorite projects and chats</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Favorites</div>
        <div className="empty-state-description">No favorites yet</div>
      </div>
    </div>
  );
}

function CreateProjectPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Create Project</h1>
        <p className="page-subtitle">Start a new project</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Create Project</div>
        <div className="empty-state-description">Project creation form</div>
      </div>
    </div>
  );
}

function ChatPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Chat</h1>
        <p className="page-subtitle">AI-powered assistant</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Chat</div>
        <div className="empty-state-description">Chat interface</div>
      </div>
    </div>
  );
}

function ArchivesPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Archives</h1>
        <p className="page-subtitle">Archived chats</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Archives</div>
        <div className="empty-state-description">View archived chats</div>
      </div>
    </div>
  );
}

// Main App
function AppContent() {
  return (
    <div className="app">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/worklist" element={<WorklistPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<CreateProjectPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/chat/:id" element={<ChatPage />} />
          <Route path="/archives" element={<ArchivesPage />} />
        </Routes>
        <footer className="footer">
          © 2026 Accenture. All rights reserved.
        </footer>
      </main>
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
