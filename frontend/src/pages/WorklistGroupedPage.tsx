import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_grouped, get_worklist_filter_options, complete_task } from '../api-client';
import type { WorklistGroupedClient, WorklistGroupedProject, WorklistGroupedStep, WorklistGroupedTask, WorklistFilterOptions, WorklistGroupedParams, PaginationMeta } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<WorklistGroupedClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<WorklistGroupedParams>({ page: 1, page_size: 10 });
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  useEffect(() => {
    loadFilterOptions();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    if (isFilterOpen) {
      setTempSelectedClients([...selectedClients]);
      setTempSelectedProjects([...selectedProjects]);
      setTempSelectedTaskTypes([...selectedTaskTypes]);
    }
  }, [isFilterOpen, selectedClients, selectedProjects, selectedTaskTypes]);
  const loadFilterOptions = async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch {
      setFilterOptions({
        clients: [
          { id: '1', name: 'Blue Wave' },
          { id: '2', name: 'Apex Global' },
          { id: '3', name: 'Meridian Corp' },
          { id: '4', name: 'NovaTech' },
          { id: '5', name: 'Quantum Ltd' }
        ],
        projects: [
          { id: '1', name: 'Technology Reinvention' },
          { id: '2', name: 'SAP S/4HANA Enhancement' },
          { id: '3', name: 'SAP S/4HANA Optimization' },
          { id: '4', name: 'SAP S/4HANA Future' }
        ],
        task_types: ['Review', 'Approval', 'Input Required']
      });
    }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const response = await get_worklist_grouped(filters);
      setData(response.data);
      setTotalTasks(response.total_tasks);
      setTotalClients(response.total_clients);
      setPagination(response.pagination);
      const allClientIds = new Set(response.data.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.data.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = () => {
    setFilters(prev => ({ ...prev, search: search || undefined, page: 1 }));
  };
  const handleComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setData(prev => prev.map(client => ({
        ...client,
        projects: client.projects.map(project => ({
          ...project,
          steps: project.steps.map(step => ({
            ...step,
            tasks: step.tasks.map(task => task.task_id === taskId ? { ...task, task_status: 'Completed' as const, can_complete: false } : task)
          }))
        }))
      })));
      setToast({ message: 'Task marked as completed' });
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setCompletingTask(null);
    }
  };
  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };
  const applyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setFilters(prev => ({
      ...prev,
      client_id: tempSelectedClients.length > 0 ? tempSelectedClients : undefined,
      project_id: tempSelectedProjects.length > 0 ? tempSelectedProjects : undefined,
      task_type: tempSelectedTaskTypes.length > 0 ? tempSelectedTaskTypes : undefined,
      page: 1
    }));
    setIsFilterOpen(false);
  };
  const clearAllFilters = () => {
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
  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const totalFiltersCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  const getStatusDotClass = (status: string) => {
    if (status === 'Review') return 'review';
    if (status === 'Approval') return 'approval';
    if (status === 'Input Required') return 'input-required';
    return 'review';
  };
  const renderTask = (task: WorklistGroupedTask) => (
    <div key={task.task_id} className="grouped-task-row">
      <div className="grouped-task-step">{task.task_name}</div>
      <div className="grouped-task-type">
        <span className={`status-dot ${getStatusDotClass(task.task_status)}`} />
        <span className="status-text">{task.task_status}</span>
      </div>
      <div className="grouped-task-action">
        {task.task_status === 'Completed' ? (
          <div className="completed-badge">
            <span className="completed-badge-text">Completed</span>
          </div>
        ) : (
          <button
            className="btn-mark-complete"
            onClick={() => handleComplete(task.task_id)}
            disabled={completingTask === task.task_id || !task.can_complete}
          >
            {completingTask === task.task_id ? 'Completing…' : 'Mark as Completed'}
          </button>
        )}
      </div>
    </div>
  );
  const renderStep = (step: WorklistGroupedStep) => (
    <div key={step.step_id} className="grouped-step-container">
      {step.tasks.map(task => renderTask(task))}
    </div>
  );
  const renderProject = (project: WorklistGroupedProject, clientId: string) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project-container">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)} type="button">
          <img src={`${BASE}/icons/svg-52.svg`} alt="" className={`grouped-chevron${isExpanded ? '' : ' collapsed'}`} style={{ width: 14, height: 14 }} />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
        </button>
        {isExpanded && (
          <>
            <div className="grouped-table-header">
              <div className="grouped-th-step">STEP</div>
              <div className="grouped-th-task">TASK</div>
              <div className="grouped-th-status">STATUS</div>
              <div className="grouped-th-action"></div>
            </div>
            {project.steps.map(step => renderStep(step))}
          </>
        )}
      </div>
    );
  };
  const renderClient = (client: WorklistGroupedClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client-container">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)} type="button">
          <img src={`${BASE}/icons/svg-51.svg`} alt="" className={`grouped-chevron${isExpanded ? '' : ' collapsed'}`} style={{ width: 16, height: 16 }} />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
        </button>
        {isExpanded && client.projects.map(project => renderProject(project, client.client_id))}
      </div>
    );
  };
  return (
    <div className="worklist-page">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <button className="filter-btn" onClick={() => setIsFilterOpen(true)} type="button">
          <img src={`${BASE}/icons/svg-97.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')} type="button">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" type="button">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        {loading ? (
          <div className="grouped-wrapper">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="grouped-client-container">
                <div className="grouped-client-header">
                  <div className="loading-skeleton" style={{ width: 150, height: 21 }} />
                </div>
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="grouped-wrapper">
            <div className="empty-state">
              <p className="empty-state-text">No tasks found.</p>
            </div>
          </div>
        ) : (
          <div className="grouped-wrapper">
            {data.map(client => renderClient(client))}
          </div>
        )}
        {isFilterOpen && (
          <div className="filter-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-content">
              <div className="filter-dropdown-column">
                <div className="filter-column-title">CLIENT</div>
                <div className="filter-checkbox-list">
                  {filterOptions?.clients.map(client => (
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
              <div className="filter-dropdown-column">
                <div className="filter-column-title">PROJECT</div>
                <div className="filter-checkbox-list">
                  {filterOptions?.projects.map(project => (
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
              <div className="filter-dropdown-column">
                <div className="filter-column-title">TASK</div>
                <div className="filter-checkbox-list">
                  {filterOptions?.task_types.map(type => (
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
            <div className="filter-dropdown-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters} type="button">Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters} type="button">
                Apply{totalFiltersCount > 0 ? `(${totalFiltersCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      {isFilterOpen && <div className="filter-dropdown-backdrop" onClick={() => setIsFilterOpen(false)} />}
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Clients per page</span>
            <select
              className="page-size-select"
              value={pagination.page_size}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
      {toast && (
        <div className={`toast${toast.error ? ' error' : ''}`}>{toast.message}</div>
      )}
    </div>
  );
}