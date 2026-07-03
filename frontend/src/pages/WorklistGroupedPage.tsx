import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_worklist_grouped, get_worklist_filters, complete_task, BASE } from '../api-client';
import type { GroupedClient, GroupedProject, WorklistTask, WorklistGroupedParams, WorklistFiltersResponse, FilterOption } from '../types';

export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<GroupedClient[]>([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{ clients: string[]; projects: string[]; taskTypes: string[] }>({ clients: [], projects: [], taskTypes: [] });
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const loadGroupedData = useCallback(async (params: WorklistGroupedParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_grouped({
        search: params.search || undefined,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setClients(res.clients);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
      setPagination(res.pagination);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      res.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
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
      const res = await get_worklist_filters();
      setFilters(res);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadGroupedData({
      search,
      page: pagination.page,
      page_size: pagination.page_size,
    });
  }, [search, pagination.page, pagination.page_size, appliedFilters]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (size: number) => {
    setPagination(prev => ({ ...prev, page_size: size, page: 1 }));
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
            tasks: step.tasks.map(t => t.task_id === taskId ? { ...t, status: 'Completed' as const } : t)
          }))
        }))
      })));
      setToast({ message: 'Task marked as completed', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setCompletingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openFilterPanel = () => {
    setSelectedClients(appliedFilters.clients);
    setSelectedProjects(appliedFilters.projects);
    setSelectedTaskTypes(appliedFilters.taskTypes);
    setIsFilterOpen(true);
  };

  const handleClientToggle = (id: string) => {
    setSelectedClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const handleProjectToggle = (id: string) => {
    setSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  const handleTaskTypeToggle = (type: string) => {
    setSelectedTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const handleSelectAllClients = () => {
    if (filters) {
      if (selectedClients.length === filters.clients.length) {
        setSelectedClients([]);
      } else {
        setSelectedClients(filters.clients.map(c => c.id));
      }
    }
  };

  const handleSelectAllProjects = () => {
    if (filters) {
      if (selectedProjects.length === filters.projects.length) {
        setSelectedProjects([]);
      } else {
        setSelectedProjects(filters.projects.map(p => p.id));
      }
    }
  };

  const handleSelectAllTaskTypes = () => {
    if (filters) {
      if (selectedTaskTypes.length === filters.task_types.length) {
        setSelectedTaskTypes([]);
      } else {
        setSelectedTaskTypes([...filters.task_types]);
      }
    }
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ clients: selectedClients, projects: selectedProjects, taskTypes: selectedTaskTypes });
    setPagination(prev => ({ ...prev, page: 1 }));
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };

  const toggleClientExpanded = (clientId: string) => {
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

  const toggleProjectExpanded = (projectId: string) => {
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

  const getTaskIndicatorClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const getActiveFilterCount = () => {
    return selectedClients.length + selectedProjects.length + selectedTaskTypes.length;
  };

  const navigateToTableView = () => {
    navigate('/worklist');
  };

  return (
    <div className="page-container">
      <div className="page-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>

        <div className="search-bar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-96.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={openFilterPanel}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn" onClick={navigateToTableView}>
              <img src={`${BASE}/icons/svg-97.svg`} alt="Table view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/svg-98.svg`} alt="Grouped view" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner" />
        ) : error ? (
          <div className="empty-state">
            <span className="empty-state-text">{error}</span>
          </div>
        ) : clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        ) : (
          <>
            <div className="grouped-wrapper">
              {clients.map((client) => (
                <ClientAccordion
                  key={client.client_id}
                  client={client}
                  isExpanded={expandedClients.has(client.client_id)}
                  onToggle={() => toggleClientExpanded(client.client_id)}
                  expandedProjects={expandedProjects}
                  onToggleProject={toggleProjectExpanded}
                  onCompleteTask={handleCompleteTask}
                  completingTask={completingTask}
                  getTaskIndicatorClass={getTaskIndicatorClass}
                />
              ))}
            </div>

            <div className="grouped-pagination">
              <span className="grouped-pagination-text">{totalTasks} tasks across {totalClients} clients</span>
              <div className="grouped-pagination-per-page">
                <span className="grouped-pagination-text">Clients per page</span>
                <div className="pagination-select-wrapper">
                  <select
                    className="pagination-select"
                    value={pagination.page_size}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>

      {isFilterOpen && (
        <>
          <div className="filter-overlay" onClick={() => setIsFilterOpen(false)} />
          <div className="filter-panel-dropdown">
            <div className="filter-panel-dropdown-header">
              <span className="filter-panel-dropdown-title">Filters</span>
            </div>
            <div className="filter-panel-dropdown-body">
              {filters && (
                <div className="filter-columns">
                  <div className="filter-column">
                    <div className="filter-column-title">CLIENT</div>
                    <div className="filter-checkbox-list">
                      <div className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id="client-all"
                          checked={filters.clients.length > 0 && selectedClients.length === filters.clients.length}
                          onChange={handleSelectAllClients}
                        />
                        <label htmlFor="client-all">All</label>
                      </div>
                      {filters.clients.map((client: FilterOption) => (
                        <div key={client.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`client-${client.id}`}
                            checked={selectedClients.includes(client.id)}
                            onChange={() => handleClientToggle(client.id)}
                          />
                          <label htmlFor={`client-${client.id}`}>{client.name}</label>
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
                          id="project-all"
                          checked={filters.projects.length > 0 && selectedProjects.length === filters.projects.length}
                          onChange={handleSelectAllProjects}
                        />
                        <label htmlFor="project-all">All</label>
                      </div>
                      {filters.projects.map((project: FilterOption) => (
                        <div key={project.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`project-${project.id}`}
                            checked={selectedProjects.includes(project.id)}
                            onChange={() => handleProjectToggle(project.id)}
                          />
                          <label htmlFor={`project-${project.id}`}>{project.name}</label>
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
                          id="task-all"
                          checked={filters.task_types.length > 0 && selectedTaskTypes.length === filters.task_types.length}
                          onChange={handleSelectAllTaskTypes}
                        />
                        <label htmlFor="task-all">All</label>
                      </div>
                      {filters.task_types.map((type: string) => (
                        <div key={type} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`tasktype-${type}`}
                            checked={selectedTaskTypes.includes(type)}
                            onChange={() => handleTaskTypeToggle(type)}
                          />
                          <label htmlFor={`tasktype-${type}`}>{type}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="filter-panel-dropdown-footer">
              <button className="filter-clear-link" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

interface ClientAccordionProps {
  client: GroupedClient;
  isExpanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (projectId: string) => void;
  onCompleteTask: (taskId: string) => Promise<void>;
  completingTask: string | null;
  getTaskIndicatorClass: (taskType: string) => string;
}

function ClientAccordion({ client, isExpanded, onToggle, expandedProjects, onToggleProject, onCompleteTask, completingTask, getTaskIndicatorClass }: ClientAccordionProps) {
  return (
    <div className="client-accordion">
      <button className="client-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-99.svg`} alt="" className={`client-chevron ${isExpanded ? 'expanded' : ''}`} />
        <span className="client-name">{client.client_name}</span>
        <span className="client-count">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {isExpanded && (
        <div className="client-content">
          {client.projects.map((project) => (
            <ProjectAccordion
              key={project.project_id}
              project={project}
              isExpanded={expandedProjects.has(project.project_id)}
              onToggle={() => onToggleProject(project.project_id)}
              onCompleteTask={onCompleteTask}
              completingTask={completingTask}
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectAccordionProps {
  project: GroupedProject;
  isExpanded: boolean;
  onToggle: () => void;
  onCompleteTask: (taskId: string) => Promise<void>;
  completingTask: string | null;
  getTaskIndicatorClass: (taskType: string) => string;
}

function ProjectAccordion({ project, isExpanded, onToggle, onCompleteTask, completingTask, getTaskIndicatorClass }: ProjectAccordionProps) {
  return (
    <div className="project-accordion">
      <button className="project-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-100.svg`} alt="" className={`project-chevron ${isExpanded ? 'expanded' : ''}`} />
        <span className="project-name">{project.project_name}</span>
        <span className="project-count">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {isExpanded && (
        <div className="project-content">
          <div className="step-table-header">
            <span className="step-header-col step-col">STEP</span>
            <span className="step-header-col task-col">TASK</span>
            <span className="step-header-col status-col">STATUS</span>
            <span className="step-header-col action-col"></span>
          </div>
          <StepTaskList
            steps={project.steps}
            onCompleteTask={onCompleteTask}
            completingTask={completingTask}
            getTaskIndicatorClass={getTaskIndicatorClass}
          />
        </div>
      )}
    </div>
  );
}

interface StepTaskListProps {
  steps: { step_id: string; step_name: string; tasks: WorklistTask[] }[];
  onCompleteTask: (taskId: string) => Promise<void>;
  completingTask: string | null;
  getTaskIndicatorClass: (taskType: string) => string;
}

function StepTaskList({ steps, onCompleteTask, completingTask, getTaskIndicatorClass }: StepTaskListProps) {
  return (
    <>
      {steps.map((step) => (
        step.tasks.map((task) => (
          <div key={task.task_id} className="step-row">
            <div className="step-name-col">
              <span className="step-name">{step.step_name}</span>
            </div>
            <div className="step-task-col">
              <span className={`step-task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
              <span className="step-task-type">{task.task_type}</span>
            </div>
            <div className="step-status-col">
              {task.status === 'Completed' ? (
                <span className="btn-completed">Completed</span>
              ) : (
                <button
                  className="btn-mark-completed"
                  onClick={() => onCompleteTask(task.task_id)}
                  disabled={completingTask === task.task_id}
                >
                  {completingTask === task.task_id ? 'Completing…' : 'Mark as Completed'}
                </button>
              )}
            </div>
            <div className="step-action-col"></div>
          </div>
        ))
      ))}
    </>
  );
}