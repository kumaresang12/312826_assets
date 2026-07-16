import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import './App.css';
import {
  getWorklist,
  getWorklistFilters,
  updateTaskStatus,
  getUserProfile,
  getRecentChats,
  type GetWorklistParams
} from './api-client';
import type {
  WorklistTask,
  WorklistFiltersResponse,
  UserProfileResponse,
  ChatSummaryResponse,
  PaginationMeta,
  TaskStatus
} from './types';

const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');

function Sidebar({ user, recentChats }: { user: UserProfileResponse | null; recentChats: ChatSummaryResponse[] }) {
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button className="new-chat-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Chat
        </button>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
          </svg>
          Dashboard
        </NavLink>
        <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
          </svg>
          Worklist
        </NavLink>
        <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
          </svg>
          Marketplace
        </NavLink>
        <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
          </svg>
          Projects
        </NavLink>
        <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          Favorites
        </NavLink>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
          <span>Projects</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        {projectsOpen && (
          <div className="sidebar-section-content">
            <div className="sidebar-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create Project
            </div>
            <div className="sidebar-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
              </svg>
              Technology Rein…
            </div>
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
          <span>Recent Chats</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        {chatsOpen && (
          <div className="sidebar-section-content">
            <div className="sidebar-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Start new chat
            </div>
            {recentChats.map(chat => (
              <div key={chat.id} className="sidebar-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
                {chat.title?.substring(0, 18) || 'Untitled'}…
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4" />
          </svg>
          Archives
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="user-avatar">
            {user?.name?.split(' ').map(n => n[0]).join('') || 'MH'}
          </div>
          <div className="user-info">
            <div className="user-name">{user?.name || 'Matthew Hogger'}</div>
            <div className="user-role">{user?.role || 'Solution Architect'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Header() {
  return (
    <header className="header">
      <div className="header-logo">REINVENTION.AI</div>
      <div className="header-actions">
        <button className="header-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" />
          </svg>
        </button>
        <button className="header-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
        <button className="header-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
          </svg>
        </button>
      </div>
    </header>
  );
}

function FilterPanel({
  filters,
  selectedClients,
  selectedProjects,
  selectedTaskTypes,
  onClientChange,
  onProjectChange,
  onTaskTypeChange,
  onClear,
  onApply,
  onClose
}: {
  filters: WorklistFiltersResponse | null;
  selectedClients: string[];
  selectedProjects: string[];
  selectedTaskTypes: string[];
  onClientChange: (id: string) => void;
  onProjectChange: (id: string) => void;
  onTaskTypeChange: (type: string) => void;
  onClear: () => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const totalSelected = selectedClients.length + selectedProjects.length + selectedTaskTypes.length;

  return (
    <>
      <div className="filter-overlay" onClick={onClose} />
      <div className="filter-panel">
        <div className="filter-header">
          <h3 className="filter-title">Filters</h3>
          <button className="filter-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="filter-content">
          <div className="filter-section">
            <div className="filter-section-title">Client</div>
            {filters?.clients.map(client => (
              <div key={client.id} className="filter-option">
                <input
                  type="checkbox"
                  id={`client-${client.id}`}
                  checked={selectedClients.includes(client.id)}
                  onChange={() => onClientChange(client.id)}
                />
                <label htmlFor={`client-${client.id}`}>{client.name}</label>
              </div>
            ))}
          </div>
          <div className="filter-section">
            <div className="filter-section-title">Project</div>
            {filters?.projects.map(project => (
              <div key={project.id} className="filter-option">
                <input
                  type="checkbox"
                  id={`project-${project.id}`}
                  checked={selectedProjects.includes(project.id)}
                  onChange={() => onProjectChange(project.id)}
                />
                <label htmlFor={`project-${project.id}`}>{project.name}</label>
              </div>
            ))}
          </div>
          <div className="filter-section">
            <div className="filter-section-title">Task</div>
            {filters?.task_types.map(type => (
              <div key={type} className="filter-option">
                <input
                  type="checkbox"
                  id={`task-${type}`}
                  checked={selectedTaskTypes.includes(type)}
                  onChange={() => onTaskTypeChange(type)}
                />
                <label htmlFor={`task-${type}`}>{type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-footer">
          <button className="filter-clear" onClick={onClear}>Clear All</button>
          <button className="filter-apply" onClick={onApply}>
            Apply{totalSelected > 0 ? `(${totalSelected})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}

function getStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'pending': return 'Mark as Completed';
    case 'completed': return 'Completed';
    case 'input_required': return 'Input Required';
    case 'approval': return 'Approval';
    case 'in_progress': return 'In Progress';
    default: return status;
  }
}

function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{ clients: string[]; projects: string[]; taskTypes: string[] }>({ clients: [], projects: [], taskTypes: [] });

  const fetchWorklist = useCallback(async () => {
    setLoading(true);
    try {
      const params: GetWorklistParams = { page, page_size: pageSize };
      if (search) params.search = search;
      if (appliedFilters.clients.length) params.client_id = appliedFilters.clients;
      if (appliedFilters.projects.length) params.project_id = appliedFilters.projects;
      if (appliedFilters.taskTypes.length) params.task_type = appliedFilters.taskTypes;
      const result = await getWorklist(params);
      setTasks(result.tasks);
      setPagination(result.pagination);
    } catch (err) {
      console.error('Failed to fetch worklist:', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, appliedFilters]);

  useEffect(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  useEffect(() => {
    getWorklistFilters().then(setFilters).catch(console.error);
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const handleStatusClick = async (task: WorklistTask) => {
    if (task.status === 'completed') return;
    try {
      await updateTaskStatus(task.id, 'completed');
      fetchWorklist();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ clients: selectedClients, projects: selectedProjects, taskTypes: selectedTaskTypes });
    setPage(1);
    setShowFilters(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };

  const toggleClient = (id: string) => {
    setSelectedClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const toggleProject = (id: string) => {
    setSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  const toggleTaskType = (type: string) => {
    setSelectedTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const start = pagination ? (pagination.page - 1) * pagination.page_size + 1 : 0;
  const end = pagination ? Math.min(pagination.page * pagination.page_size, pagination.total_items) : 0;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search clients, projects or steps..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="toolbar-btn" onClick={() => setShowFilters(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          Filter
        </button>
        <button className="toolbar-btn-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
        </button>
        <button className="toolbar-btn-icon" onClick={fetchWorklist}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
        </button>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <p>Tasks will appear here when assigned to you.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Project</th>
                <th>Step</th>
                <th>Task</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td>{task.project_name}</td>
                  <td>{task.step_name}</td>
                  <td><span className="cell-task-type">{task.task_name}</span></td>
                  <td>
                    <button
                      className={`status-badge ${task.status}`}
                      onClick={() => handleStatusClick(task)}
                      disabled={task.status === 'completed'}
                    >
                      {task.status === 'completed' && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                      {getStatusLabel(task.status)}
                    </button>
                  </td>
                  <td>
                    <button className="row-action-btn">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination && pagination.total_items > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              <span>Showing {start}–{end} of {pagination.total_items} results</span>
              <div>
                <span>Results per page </span>
                <select
                  className="pagination-select"
                  value={pageSize}
                  onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => setPage(p => p - 1)}
                disabled={page === 1}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(p => (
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
                onClick={() => setPage(p => p + 1)}
                disabled={page === pagination.total_pages}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {showFilters && (
        <FilterPanel
          filters={filters}
          selectedClients={selectedClients}
          selectedProjects={selectedProjects}
          selectedTaskTypes={selectedTaskTypes}
          onClientChange={toggleClient}
          onProjectChange={toggleProject}
          onTaskTypeChange={toggleTaskType}
          onClear={handleClearFilters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      )}
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">Coming soon</p>
      </div>
    </div>
  );
}

function AppContent() {
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatSummaryResponse[]>([]);

  useEffect(() => {
    getUserProfile().then(setUser).catch(console.error);
    getRecentChats().then(res => setRecentChats(res.chats)).catch(console.error);
  }, []);

  return (
    <div className="app-container">
      <Sidebar user={user} recentChats={recentChats} />
      <main className="main-content">
        <Header />
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route path="/worklist" element={<WorklistPage />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
          <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
          <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
        </Routes>
        <footer className="footer">
          © 2026 Accenture. All rights reserved.
        </footer>
      </main>
      <button className="ai-chat-btn">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        AI Chat
      </button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;