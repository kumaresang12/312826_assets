import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_filter_options, update_task_status } from '../api-client';
import type { WorklistResponse, FilterOptionsResponse, TaskStatus, WorklistParams } from '../types';

export default function WorklistPage() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [clientAllChecked, setClientAllChecked] = useState(true);
  const [projectAllChecked, setProjectAllChecked] = useState(true);
  const [statusAllChecked, setStatusAllChecked] = useState(true);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'hierarchy'>('list');

  const loadWorklist = useCallback(async (params: WorklistParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_worklist(params);
      setWorklist(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const data = await get_filter_options();
      setFilterOptions(data);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadWorklist({ clients_per_page: clientsPerPage, page: currentPage });
    loadFilterOptions();
  }, [loadWorklist, loadFilterOptions, clientsPerPage, currentPage]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadWorklist({
        search: value || undefined,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        clients_per_page: clientsPerPage,
        page: 1
      });
      setCurrentPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleApplyFilters = () => {
    loadWorklist({
      search: search || undefined,
      client_id: clientAllChecked ? undefined : (selectedClients.length > 0 ? selectedClients : undefined),
      project_id: projectAllChecked ? undefined : (selectedProjects.length > 0 ? selectedProjects : undefined),
      status: statusAllChecked ? undefined : (selectedStatuses.length > 0 ? selectedStatuses : undefined),
      clients_per_page: clientsPerPage,
      page: 1
    });
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedStatuses([]);
    setClientAllChecked(true);
    setProjectAllChecked(true);
    setStatusAllChecked(true);
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      loadWorklist({
        search: search || undefined,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        clients_per_page: clientsPerPage,
        page: currentPage
      });
    } catch (e) {
      console.error('Failed to update task:', e);
    } finally {
      setUpdatingTask(null);
    }
  };

  const toggleClientFilter = (clientId: string) => {
    setClientAllChecked(false);
    setSelectedClients(prev =>
      prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
    );
  };

  const toggleProjectFilter = (projectId: string) => {
    setProjectAllChecked(false);
    setSelectedProjects(prev =>
      prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
    );
  };

  const toggleStatusFilter = (status: string) => {
    setStatusAllChecked(false);
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const handleClientAllToggle = () => {
    setClientAllChecked(true);
    setSelectedClients([]);
  };

  const handleProjectAllToggle = () => {
    setProjectAllChecked(true);
    setSelectedProjects([]);
  };

  const handleStatusAllToggle = () => {
    setStatusAllChecked(true);
    setSelectedStatuses([]);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Completed': return 'completed';
      case 'Input Required': return 'input-required';
      case 'Approval': return 'approval';
      default: return '';
    }
  };

  const filterCount = (clientAllChecked ? 0 : selectedClients.length) + 
                      (projectAllChecked ? 0 : selectedProjects.length) + 
                      (statusAllChecked ? 0 : selectedStatuses.length);

  const allTasks = worklist?.clients.flatMap(c => c.projects.flatMap(p => p.tasks)) || [];
  const totalTasks = worklist?.summary?.total_tasks || allTasks.length;
  const totalPages = worklist?.pagination?.total_pages || 1;
  const displayedStart = ((currentPage - 1) * clientsPerPage) + 1;
  const displayedEnd = Math.min(currentPage * clientsPerPage, totalTasks);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button 
          className="filter-btn" 
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          style={{ borderColor: isFilterOpen ? 'var(--color-secondary)' : 'var(--color-success)' }}
        >
          <img src={`${BASE}/icons/svg-59.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button 
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider"></div>
          <button 
            className={`view-toggle-btn ${viewMode === 'hierarchy' ? 'active' : ''}`}
            onClick={() => setViewMode('hierarchy')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="hierarchy view" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && worklist && (
        <>
          <div className="worklist-table-container">
            <div className="worklist-table-header">
              <div className="worklist-header-cell client-col">
                <span>Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-header-cell project-col">
                <span>Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-header-cell step-col">
                <span>Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-header-cell task-col">
                <span>Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-header-cell status-col">
                <span>Status</span>
              </div>
              <div className="worklist-header-cell action-col"></div>
            </div>
            {allTasks.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              allTasks.map(task => (
                <div key={task.id} className="worklist-table-row">
                  <div className="worklist-cell client-col">
                    <span className="cell-text-bold">{task.client_name}</span>
                  </div>
                  <div className="worklist-cell project-col">
                    <span className="cell-text-muted">{task.project_name}</span>
                  </div>
                  <div className="worklist-cell step-col">
                    <span className="cell-text-muted">{task.step_display_name || task.step_name}</span>
                  </div>
                  <div className="worklist-cell task-col">
                    <span className={`status-dot ${getStatusClass(task.status)}`}></span>
                    <span className="cell-text">{task.status}</span>
                  </div>
                  <div className="worklist-cell status-col">
                    {task.status === 'Completed' ? (
                      <div className="completed-badge-wrapper">
                        <span className="completed-badge">Completed</span>
                        <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 13, height: 13 }} />
                      </div>
                    ) : (
                      <button
                        className="mark-completed-btn"
                        onClick={() => handleMarkCompleted(task.id)}
                        disabled={updatingTask === task.id}
                      >
                        {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
                      </button>
                    )}
                  </div>
                  <div className="worklist-cell action-col"></div>
                </div>
              ))
            )}
          </div>
          <div className="worklist-footer">
            <div className="worklist-footer-left">
              <span className="worklist-summary">Showing {displayedStart}–{displayedEnd} of {totalTasks} results</span>
              <div className="clients-per-page">
                <span className="clients-per-page-label">Results per page</span>
                <select
                  className="clients-per-page-select"
                  value={clientsPerPage}
                  onChange={e => { setClientsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button 
                className="pagination-btn" 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{ opacity: currentPage === 1 ? 0.4 : 1 }}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  className={`pagination-page-btn ${currentPage === page ? 'active' : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}
              <button 
                className="pagination-btn"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      )}
      {isFilterOpen && (
        <>
          <div className="filter-dropdown-overlay" onClick={() => setIsFilterOpen(false)}></div>
          <div className="filter-dropdown" style={{ position: 'absolute', top: 140, right: 8, zIndex: 300 }}>
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-divider"></div>
            <div className="filter-dropdown-body">
              <div className="filter-dropdown-column">
                <span className="filter-dropdown-label">CLIENT</span>
                <div className="filter-dropdown-options">
                  <label className="filter-dropdown-option">
                    <input
                      type="checkbox"
                      checked={clientAllChecked}
                      onChange={handleClientAllToggle}
                    />
                    <span className="filter-checkbox-custom" data-checked={clientAllChecked}></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-dropdown-option">
                      <input
                        type="checkbox"
                        checked={!clientAllChecked && selectedClients.includes(client.id)}
                        onChange={() => toggleClientFilter(client.id)}
                      />
                      <span className="filter-checkbox-custom" data-checked={!clientAllChecked && selectedClients.includes(client.id)}></span>
                      <span>{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-dropdown-column-divider"></div>
              <div className="filter-dropdown-column">
                <span className="filter-dropdown-label">PROJECT</span>
                <div className="filter-dropdown-options">
                  <label className="filter-dropdown-option">
                    <input
                      type="checkbox"
                      checked={projectAllChecked}
                      onChange={handleProjectAllToggle}
                    />
                    <span className="filter-checkbox-custom" data-checked={projectAllChecked}></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-dropdown-option">
                      <input
                        type="checkbox"
                        checked={!projectAllChecked && selectedProjects.includes(project.id)}
                        onChange={() => toggleProjectFilter(project.id)}
                      />
                      <span className="filter-checkbox-custom" data-checked={!projectAllChecked && selectedProjects.includes(project.id)}></span>
                      <span>{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-dropdown-column-divider"></div>
              <div className="filter-dropdown-column">
                <span className="filter-dropdown-label">TASK</span>
                <div className="filter-dropdown-options">
                  <label className="filter-dropdown-option">
                    <input
                      type="checkbox"
                      checked={statusAllChecked}
                      onChange={handleStatusAllToggle}
                    />
                    <span className="filter-checkbox-custom" data-checked={statusAllChecked}></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.statuses.map(status => (
                    <label key={status} className="filter-dropdown-option">
                      <input
                        type="checkbox"
                        checked={!statusAllChecked && selectedStatuses.includes(status)}
                        onChange={() => toggleStatusFilter(status)}
                      />
                      <span className="filter-checkbox-custom" data-checked={!statusAllChecked && selectedStatuses.includes(status)}></span>
                      <span>{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-dropdown-divider"></div>
            <div className="filter-dropdown-footer">
              <button className="filter-clear-all-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{filterCount > 0 ? `(${filterCount})` : ''}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}