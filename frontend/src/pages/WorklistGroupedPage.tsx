import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_grouped, get_worklist_filters, complete_task } from '../api-client';
import type { WorklistGroupedParams, WorklistGroupedResponse, WorklistFiltersResponse, FilterOption, GroupedClient, GroupedProject, WorklistTask } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WorklistGroupedParams>({ page: 1, page_size: 10 });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<string[]>([]);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    try {
      const response = await get_worklist_grouped(params);
      setData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilterOptions(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
    loadFilters();
  }, []);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const newFilters = { ...filters, search: searchTerm || undefined, page: 1 };
      setFilters(newFilters);
      loadData(newFilters);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const handleCompleteTask = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      if (data) {
        const updatedClients = data.clients.map(client => ({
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
        }));
        setData({ ...data, clients: updatedClients });
      }
      setToast('Task marked as completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const handleOpenFilter = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setIsFilterOpen(true);
  };
  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    const newFilters: WorklistGroupedParams = {
      ...filters,
      client_id: tempSelectedClients.length > 0 ? tempSelectedClients[0] : undefined,
      project_id: tempSelectedProjects.length > 0 ? tempSelectedProjects[0] : undefined,
      task_type: tempSelectedTaskTypes.length > 0 ? tempSelectedTaskTypes[0] as any : undefined,
      page: 1
    };
    setFilters(newFilters);
    loadData(newFilters);
    setIsFilterOpen(false);
  };
  const handleClearFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };
  const toggleTempClient = (id: string) => {
    setTempSelectedClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };
  const toggleTempProject = (id: string) => {
    setTempSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };
  const toggleTempTaskType = (type: string) => {
    setTempSelectedTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };
  const handlePageSizeChange = (pageSize: number) => {
    const newFilters = { ...filters, page_size: pageSize, page: 1 };
    setFilters(newFilters);
    loadData(newFilters);
  };
  const handleViewToggle = () => {
    navigate('/worklist');
  };
  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const getTaskIndicatorClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const activeFilterCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-96.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'filter-btn-active' : ''}`} onClick={handleOpenFilter}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={handleViewToggle}>
            <img src={`${BASE}/icons/svg-97.svg`} alt="table view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-98.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        {isFilterOpen && (
          <div className="filter-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-body">
              {filterOptions && (
                <div className="filter-columns">
                  <div className="filter-column">
                    <div className="filter-column-title">CLIENT</div>
                    <div className="filter-checkbox-list">
                      {filterOptions.clients.map((client: FilterOption) => (
                        <label key={client.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedClients.includes(client.id)}
                            onChange={() => toggleTempClient(client.id)}
                          />
                          <span>{client.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">PROJECT</div>
                    <div className="filter-checkbox-list">
                      {filterOptions.projects.map((project: FilterOption) => (
                        <label key={project.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedProjects.includes(project.id)}
                            onChange={() => toggleTempProject(project.id)}
                          />
                          <span>{project.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">TASK</div>
                    <div className="filter-checkbox-list">
                      {filterOptions.task_types.map((type: string) => (
                        <label key={type} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedTaskTypes.includes(type)}
                            onChange={() => toggleTempTaskType(type)}
                          />
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="filter-dropdown-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
        {isFilterOpen && <div className="filter-overlay" onClick={() => setIsFilterOpen(false)} />}
      </div>
      <div className="grouped-container">
        {loading ? (
          <div style={{ padding: 40 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ marginBottom: 16 }}>
                <div className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
                <div className="loading-skeleton" style={{ height: 37, marginBottom: 4, marginLeft: 28 }} />
                <div className="loading-skeleton" style={{ height: 49, marginLeft: 56 }} />
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found</span>
          </div>
        ) : (
          data.clients.map((client: GroupedClient) => (
            <div key={client.client_id} className="client-group">
              <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                <img
                  src={`${BASE}/icons/svg-99.svg`}
                  alt="expand"
                  className={`client-chevron ${!expandedClients.has(client.client_id) ? 'collapsed' : ''}`}
                />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </div>
              {expandedClients.has(client.client_id) && (
                client.projects.map((project: GroupedProject) => (
                  <div key={project.project_id} className="project-group">
                    <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                      <img
                        src={`${BASE}/icons/svg-100.svg`}
                        alt="expand"
                        className={`project-chevron ${!expandedProjects.has(project.project_id) ? 'collapsed' : ''}`}
                      />
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <>
                        <div className="step-table-header">
                          <div className="step-header-col step-col">STEP</div>
                          <div className="step-header-col task-col">TASK</div>
                          <div className="step-header-col status-col">STATUS</div>
                          <div className="step-header-col action-col"></div>
                        </div>
                        {project.steps.map(step => (
                          step.tasks.map((task: WorklistTask) => (
                            <div key={task.task_id} className="step-row">
                              <div className="step-name">{step.step_name}</div>
                              <div className="step-task">
                                <span className={`step-task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                                <span className="step-task-text">{task.task_type}</span>
                              </div>
                              <div className="step-status">
                                {task.status === 'Completed' ? (
                                  <span className="status-btn completed">Completed</span>
                                ) : (
                                  <button
                                    className="status-btn mark-completed"
                                    onClick={() => handleCompleteTask(task.task_id)}
                                    disabled={completingTask === task.task_id}
                                  >
                                    {completingTask === task.task_id ? 'Completing...' : 'Mark as Completed'}
                                  </button>
                                )}
                              </div>
                              <div className="step-action"></div>
                            </div>
                          ))
                        ))}
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <span className="grouped-pagination-text">
          {data ? `${data.total_tasks} tasks across ${data.total_clients} clients` : '0 tasks across 0 clients'}
        </span>
        <div className="grouped-pagination-per-page">
          <span className="grouped-pagination-text">Clients per page</span>
          <select
            className="pagination-select"
            value={data?.pagination.page_size || 10}
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}