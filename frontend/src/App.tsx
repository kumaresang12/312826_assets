import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import './App.css';
import {
  getWorklistTasks,
  getWorklistFilters,
  updateTaskStatus,
  getNavigationData,
  getExportUrl,
} from './api-client';
import type {
  TaskItem,
  TaskStatus,
  FilterOptionsResponse,
  NavigationResponse,
  PaginationMeta,
} from './types';

// Sidebar Component
function Sidebar({ navData }: { navData: NavigationResponse | null }) {
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  const handleNewChat = () => {
    alert('New chat functionality would open here');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <img src="/icons/svg.svg" alt="Logo" />
          <span>AIRE</span>
        </div>
        <button className="new-chat-btn" onClick={handleNewChat}>
          <span>+</span> New Chat
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-1.svg" alt="" /> Dashboard
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-2.svg" alt="" /> Worklist
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-3.svg" alt="" /> Marketplace
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/svg-8.svg" alt="" /> Projects
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <img src="/icons/vector.svg" alt="" /> Favorites
          </NavLink>
        </div>

        <div className="nav-section">
          <button className="nav-item">
            <img src="/icons/svg-8.svg" alt="" /> Create Project
          </button>
        </div>

        <div className="nav-accordion">
          <div className="nav-accordion-header" onClick={() => setProjectsOpen(!projectsOpen)}>
            <span>Projects</span>
            <span>{projectsOpen ? '▼' : '▶'}</span>
          </div>
          {projectsOpen && (
            <div className="nav-accordion-content">
              {navData?.recent_projects.map((project) => (
                <NavLink key={project.id} to={`/projects/${project.id}`} className="nav-subitem">
                  {project.name.length > 18 ? project.name.substring(0, 18) + '…' : project.name}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="nav-accordion">
          <div className="nav-accordion-header" onClick={() => setChatsOpen(!chatsOpen)}>
            <span>Recent Chats</span>
            <span>{chatsOpen ? '▼' : '▶'}</span>
          </div>
          {chatsOpen && (
            <div className="nav-accordion-content">
              <button className="nav-subitem" onClick={handleNewChat}>
                + Start new chat
              </button>
              {navData?.recent_chats.map((chat) => (
                <NavLink key={chat.id} to={`/chat/${chat.id}`} className="nav-subitem">
                  {chat.title.length > 18 ? chat.title.substring(0, 18) + '…' : chat.title}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="nav-section">
          <NavLink to="/archives" className="nav-item">
            <img src="/icons/vector-1.svg" alt="" /> Archives
          </NavLink>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="user-avatar">
            {navData?.user.name.split(' ').map(n => n[0]).join('') || 'MH'}
          </div>
          <div className="user-info">
            <div className="user-name">{navData?.user.name || 'Matthew Hogger'}</div>
            <div className="user-role">{navData?.user.role || 'Solution Architect'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// Header Component
function Header({ unreadCount }: { unreadCount: number }) {
  return (
    <header className="header">
      <div className="header-actions">
        <button className="header-btn">
          {unreadCount > 0 && <span className="notification-badge"></span>}
          <img src="/icons/vector-2.svg" alt="Notifications" />
        </button>
        <button className="header-btn">
          <img src="/icons/vector-3.svg" alt="Settings" />
        </button>
        <button className="header-btn">
          <img src="/icons/vector-4.svg" alt="Help" />
        </button>
      </div>
    </header>
  );
}

// Status Badge Component
function StatusBadge({ status, onMarkComplete }: { status: TaskStatus; onMarkComplete?: () => void }) {
  const getStatusClass = () => {
    switch (status) {
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'APPROVAL': return 'approval';
      default: return '';
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case 'PENDING': return 'Mark as Completed';
      case 'COMPLETED': return 'Completed';
      case 'INPUT_REQUIRED': return 'Input Required';
      case 'APPROVAL': return 'Approval';
      default: return status;
    }
  };

  if (status === 'PENDING' && onMarkComplete) {
    return (
      <button className={`status-badge ${getStatusClass()}`} onClick={onMarkComplete}>
        {getStatusLabel()}
      </button>
    );
  }

  return (
    <span className={`status-badge ${getStatusClass()}`}>
      {status === 'COMPLETED' && '✓ '}
      {getStatusLabel()}
    </span>
  );
}

// Filter Panel Component
function FilterPanel({
  isOpen,
  onClose,
  filters,
  selectedClients,
  onClientChange,
  onApply,
  onClear,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterOptionsResponse | null;
  selectedClients: string[];
  onClientChange: (clientId: string) => void;
  onApply: () => void;
  onClear: () => void;
}) {
  if (!isOpen) return null;

  const selectedCount = selectedClients.length;

  return (
    <>
      <div className="filter-overlay" onClick={onClose}></div>
      <div className="filter-panel">
        <div className="filter-header">
          <h3 className="filter-title">Filters</h3>
          <button className="filter-close" onClick={onClose}>✕</button>
        </div>
        <div className="filter-body">
          <div className="filter-section">
            <div className="filter-section-title">Client</div>
            <div className="filter-option">
              <input
                type="checkbox"
                id="client-all"
                checked={selectedClients.length === 0}
                onChange={onClear}
              />
              <label htmlFor="client-all">All</label>
            </div>
            {filters?.clients.map((client) => (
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
        </div>
        <div className="filter-footer">
          <button className="filter-btn secondary" onClick={onClear}>Clear All</button>
          <button className="filter-btn primary" onClick={onApply}>
            Apply{selectedCount > 0 ? `(${selectedCount})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}

// Worklist Page Component
function WorklistPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [filters, setFilters] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [appliedClients, setAppliedClients] = useState<string[]>([]);
  const [searchDebounce, setSearchDebounce] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Load filters
  useEffect(() => {
    getWorklistFilters().then(setFilters).catch(console.error);
  }, []);

  // Load tasks
  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getWorklistTasks({
        page,
        page_size: pageSize,
        search: searchDebounce || undefined,
        client_id: appliedClients.length > 0 ? appliedClients : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setTasks(result.data);
      setPagination(result.pagination);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchDebounce, appliedClients, sortBy, sortOrder]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const handleMarkComplete = async (taskId: string) => {
    try {
      await updateTaskStatus(taskId, { status: 'COMPLETED' });
      loadTasks();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleClientChange = (clientId: string) => {
    setSelectedClients((prev) =>
      prev.includes(clientId) ? prev.filter((id) => id !== clientId) : [...prev, clientId]
    );
  };

  const handleApplyFilters = () => {
    setAppliedClients(selectedClients);
    setPage(1);
    setFilterOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
  };

  const handleExport = () => {
    const url = getExportUrl({
      search: searchDebounce || undefined,
      client_id: appliedClients.length > 0 ? appliedClients : undefined,
      format: 'csv',
    });
    window.open(url, '_blank');
  };

  const startItem = pagination ? (pagination.page - 1) * pagination.page_size + 1 : 0;
  const endItem = pagination ? Math.min(pagination.page * pagination.page_size, pagination.total_items) : 0;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <img src="/icons/svg-19.svg" alt="Search" />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="toolbar-btn" onClick={() => { setSelectedClients(appliedClients); setFilterOpen(true); }}>
          <img src="/icons/svg-20.svg" alt="Filter" />
          Filters{appliedClients.length > 0 ? ` (${appliedClients.length})` : ''}
        </button>
        <div className="toolbar-spacer"></div>
        <button className="toolbar-btn" onClick={handleExport}>
          <img src="/icons/vector-6.svg" alt="Export" />
          Export
        </button>
        <button className="toolbar-btn" onClick={loadTasks}>
          <img src="/icons/vector-7.svg" alt="Refresh" />
        </button>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading">
            <div className="loading-spinner"></div>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <p className="empty-state-text">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('client_name')} className={sortBy === 'client_name' ? 'sorted' : ''}>
                    Client <span className="sort-icon">{sortBy === 'client_name' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </th>
                  <th onClick={() => handleSort('project_name')} className={sortBy === 'project_name' ? 'sorted' : ''}>
                    Project <span className="sort-icon">{sortBy === 'project_name' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </th>
                  <th onClick={() => handleSort('step_name')} className={sortBy === 'step_name' ? 'sorted' : ''}>
                    Step <span className="sort-icon">{sortBy === 'step_name' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </th>
                  <th onClick={() => handleSort('task_name')} className={sortBy === 'task_name' ? 'sorted' : ''}>
                    Task <span className="sort-icon">{sortBy === 'task_name' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </th>
                  <th onClick={() => handleSort('status')} className={sortBy === 'status' ? 'sorted' : ''}>
                    Status <span className="sort-icon">{sortBy === 'status' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td>{task.client.name}</td>
                    <td>{task.project.name}</td>
                    <td>{task.step.name}</td>
                    <td>{task.task_name}</td>
                    <td>
                      <StatusBadge
                        status={task.status}
                        onMarkComplete={task.status === 'PENDING' ? () => handleMarkComplete(task.id) : undefined}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <div className="pagination-info">
                Showing {startItem}–{endItem} of {pagination?.total_items || 0} results
              </div>
              <div className="pagination-controls">
                <span>Results per page</span>
                <select
                  className="pagination-select"
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: pagination?.total_pages || 0 }, (_, i) => i + 1).map((p) => (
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
                  disabled={page === (pagination?.total_pages || 1)}
                  onClick={() => setPage(page + 1)}
                >
                  ›
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <FilterPanel
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        selectedClients={selectedClients}
        onClientChange={handleClientChange}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
      />
    </div>
  );
}

// Placeholder pages
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is under construction</p>
      </div>
      <div className="empty-state">
        <div className="empty-state-title">Coming Soon</div>
        <p className="empty-state-text">This feature is not yet implemented</p>
      </div>
    </div>
  );
}

// Footer Component
function Footer() {
  return (
    <footer className="footer">
      © 2026 Accenture. All rights reserved.
    </footer>
  );
}

// Main App Component
function AppContent() {
  const [navData, setNavData] = useState<NavigationResponse | null>(null);
  const location = useLocation();

  useEffect(() => {
    getNavigationData().then(setNavData).catch(console.error);
  }, []);

  // Redirect root to worklist
  useEffect(() => {
    if (location.pathname === '/') {
      window.location.replace('/worklist');
    }
  }, [location]);

  return (
    <div className="app-layout">
      <Sidebar navData={navData} />
      <main className="main-content">
        <Header unreadCount={navData?.unread_notifications_count || 0} />
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route path="/worklist" element={<WorklistPage />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
          <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
          <Route path="/projects/:id" element={<PlaceholderPage title="Project Details" />} />
          <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
          <Route path="/chat/:id" element={<PlaceholderPage title="Chat" />} />
          <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
        </Routes>
        <Footer />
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