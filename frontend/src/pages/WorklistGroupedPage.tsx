import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_grouped, get_worklist_filters, complete_task } from '../api-client';
import type { GroupedClient, WorklistGroupedParams, WorklistFiltersResponse, WorklistTask } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<GroupedClient[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [pendingClients, setPendingClients] = useState<string[]>([]);
  const [pendingProjects, setPendingProjects] = useState<string[]>([]);
  const [pendingTaskTypes, setPendingTaskTypes] = useState<string[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const loadData = useCallback(async (params: WorklistGroupedParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_grouped({
        search: params.search || undefined,
        client_id: params.client_id || undefined,
        project_id: params.project_id || undefined,
        task_type: params.task_type || undefined,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setClients(response.clients);
      setPagination(response.pagination);
      setTotalTasks(response.total_tasks);
      setTotalClients(response.total_clients);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size]);
  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilters(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);
  useEffect(() => {
    loadData({});
    loadFilters();
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleOpenFilterPanel = () => {
    setPendingClients([...selectedClients]);
    setPendingProjects([...selectedProjects]);
    setPendingTaskTypes([...selectedTaskTypes]);
    setIsFilterOpen(true);
  };
  const handleApplyFilters = () => {
    setSelectedClients([...pendingClients]);
    setSelectedProjects([...pendingProjects]);
    setSelectedTaskTypes([...pendingTaskTypes]);
    loadData({
      search,
      client_id: pendingClients[0],
      project_id: pendingProjects[0],
      task_type: pendingTaskTypes[0] as 'Review' | 'Approval' | 'Input Required' | undefined,
      page: 1,
    });
    setIsFilterOpen(false);
  };
  const handleClearFilters = () => {
    setPendingClients([]);
    setPendingProjects([]);
    setPendingTaskTypes([]);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    loadData({ page_size: newSize, page: 1 });
  };
  const handleCompleteTask = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setClients(prev => prev.map(client => ({
        ...client,
        projects: client.projects.map(project => ({
          ...project,
          steps: project.steps.map(step => ({
            ...step,
            tasks: step.tasks.map(task =>
              task.task_id === taskId ? { ...task, status: 'Completed' as const } : task
            )
          }))
        }))
      })));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const handleViewToggle = () => {
    navigate('/worklist');
  };
  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };
  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };
  const togglePendingClientFilter = (id: string) => {
    setPendingClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };
  const togglePendingProjectFilter = (id: string) => {
    setPendingProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };
  const togglePendingTaskTypeFilter = (type: string) => {
    setPendingTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };
  const getTaskTypeDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const activeFilterCount = pendingClients.length + pendingProjects.length + pendingTaskTypes.length;
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-96.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-button" onClick={handleOpenFilterPanel} type="button">
          <img src={`${BASE}/icons/svg-51.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className="view-toggle-btn"
            onClick={handleViewToggle}
            type="button"
          >
            <img src={`${BASE}/icons/svg-97.svg`} alt="Table view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn active"
            type="button"
          >
            <img src={`${BASE}/icons/svg-98.svg`} alt="Grouped view" />
          </button>
        </div>
        {isFilterOpen && (
          <>
            <div className="filter-panel-overlay" onClick={() => setIsFilterOpen(false)} />
            <div className="filter-panel-dropdown">
              <div className="filter-panel-dropdown-header">
                <span className="filter-panel-dropdown-title">Filters</span>
              </div>
              <div className="filter-panel-dropdown-body">
                <div className="filter-column">
                  <div className="filter-column-title">CLIENT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="client-all-grouped"
                        checked={pendingClients.length === 0}
                        onChange={() => setPendingClients([])}
                      />
                      <label htmlFor="client-all-grouped">All</label>
                    </div>
                    {filters?.clients.map((client) => (
                      <div key={client.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`client-grouped-${client.id}`}
                          checked={pendingClients.includes(client.id)}
                          onChange={() => togglePendingClientFilter(client.id)}
                        />
                        <label htmlFor={`client-grouped-${client.id}`}>{client.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">PROJECT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="project-all-grouped"
                        checked={pendingProjects.length === 0}
                        onChange={() => setPendingProjects([])}
                      />
                      <label htmlFor="project-all-grouped">All</label>
                    </div>
                    {filters?.projects.map((project) => (
                      <div key={project.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`project-grouped-${project.id}`}
                          checked={pendingProjects.includes(project.id)}
                          onChange={() => togglePendingProjectFilter(project.id)}
                        />
                        <label htmlFor={`project-grouped-${project.id}`}>{project.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">TASK</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="task-all-grouped"
                        checked={pendingTaskTypes.length === 0}
                        onChange={() => setPendingTaskTypes([])}
                      />
                      <label htmlFor="task-all-grouped">All</label>
                    </div>
                    {filters?.task_types.map((type) => (
                      <div key={type} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`type-grouped-${type}`}
                          checked={pendingTaskTypes.includes(type)}
                          onChange={() => togglePendingTaskTypeFilter(type)}
                        />
                        <label htmlFor={`type-grouped-${type}`}>{type}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-panel-dropdown-footer">
                <button className="btn-clear-all" onClick={handleClearFilters} type="button">Clear All</button>
                <button className="btn-apply-dropdown" onClick={handleApplyFilters} type="button">
                  Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {loading && <div className="loading-state">Loading tasks...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && clients.length === 0 && (
        <div className="empty-state">
          <p>No tasks found.</p>
        </div>
      )}
      {!loading && !error && clients.length > 0 && (
        <>
          <div className="grouped-container">
            {clients.map((client) => (
              <div key={client.client_id} className="client-group">
                <button
                  className="client-header"
                  onClick={() => toggleClientExpand(client.client_id)}
                  type="button"
                >
                  <img
                    src={`${BASE}/icons/svg-99.svg`}
                    alt=""
                    className={`expand-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}
                  />
                  <span className="client-name">{client.client_name}</span>
                  <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
                </button>
                {expandedClients.has(client.client_id) && (
                  <div className="client-content">
                    {client.projects.map((project) => (
                      <div key={project.project_id} className="project-group">
                        <button
                          className="project-header"
                          onClick={() => toggleProjectExpand(project.project_id)}
                          type="button"
                        >
                          <img
                            src={`${BASE}/icons/svg-100.svg`}
                            alt=""
                            className={`expand-icon ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}
                          />
                          <span className="project-name">{project.project_name}</span>
                          <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                        </button>
                        {expandedProjects.has(project.project_id) && (
                          <div className="project-content">
                            <div className="step-table-header">
                              <div className="step-col">STEP</div>
                              <div className="task-col">TASK</div>
                              <div className="status-col">STATUS</div>
                              <div className="action-col"></div>
                            </div>
                            {project.steps.map((step) =>
                              step.tasks.map((task: WorklistTask) => (
                                <div key={task.task_id} className="step-row">
                                  <div className="step-col">
                                    <span className="step-name">{step.step_name}</span>
                                  </div>
                                  <div className="task-col">
                                    <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                                    <span className="task-type-text">{task.task_type}</span>
                                  </div>
                                  <div className="status-col">
                                    {task.status === 'Completed' ? (
                                      <span className="status-badge completed">Completed</span>
                                    ) : (
                                      <button
                                        className="btn-mark-complete"
                                        onClick={() => handleCompleteTask(task.task_id)}
                                        disabled={completingTask === task.task_id}
                                        type="button"
                                      >
                                        {completingTask === task.task_id ? 'Completing...' : 'Mark as Completed'}
                                      </button>
                                    )}
                                  </div>
                                  <div className="action-col"></div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="showing-text">{totalTasks} tasks across {totalClients} clients</span>
              <span className="page-size-label">Clients per page</span>
              <select
                className="page-size-select"
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}