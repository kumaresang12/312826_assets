import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistClientItem, WorklistListParams, TaskStatus, WorklistFilterOptions } from '../types';

interface FilterCheckboxGroupProps {
  label: string;
  options: { id: string; name: string }[];
  selected: Set<string>;
  allSelected: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
}

function FilterCheckboxGroup({ label, options, selected, allSelected, onToggle, onToggleAll }: FilterCheckboxGroupProps) {
  return (
    <div className="filter-group">
      <div className="filter-label">{label}</div>
      <div className="filter-options">
        <label className="filter-option">
          <span className={`filter-checkbox ${allSelected ? 'checked' : ''}`}>
            {allSelected && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: '12px', height: '12px' }} />}
          </span>
          <span className="filter-option-text">All</span>
        </label>
        {options.map(opt => (
          <label key={opt.id} className="filter-option" onClick={() => onToggle(opt.id)}>
            <span className={`filter-checkbox ${selected.has(opt.id) ? 'checked' : ''}`}>
              {selected.has(opt.id) && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: '12px', height: '12px' }} />}
            </span>
            <span className="filter-option-text">{opt.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

interface FilterPanelProps {
  filterOptions: WorklistFilterOptions | null;
  selectedClients: Set<string>;
  selectedProjects: Set<string>;
  selectedStatuses: Set<string>;
  onToggleClient: (id: string) => void;
  onToggleProject: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onClearAll: () => void;
  onApply: () => void;
  onClose: () => void;
  activeFilterCount: number;
}

function FilterPanel({
  filterOptions,
  selectedClients,
  selectedProjects,
  selectedStatuses,
  onToggleClient,
  onToggleProject,
  onToggleStatus,
  onClearAll,
  onApply,
  onClose,
  activeFilterCount
}: FilterPanelProps) {
  if (!filterOptions) return null;
  const clientsAllSelected = selectedClients.size === 0;
  const projectsAllSelected = selectedProjects.size === 0;
  const statusesAllSelected = selectedStatuses.size === 0;
  const statusOptions = [
    { id: 'review', name: 'Review' },
    { id: 'approval', name: 'Approval' },
    { id: 'input_required', name: 'Input Required' }
  ];
  return (
    <div className="filter-panel-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={e => e.stopPropagation()}>
        <div className="filter-panel-header">
          <span className="filter-panel-title">Filters</span>
        </div>
        <div className="filter-panel-divider" />
        <div className="filter-panel-content">
          <FilterCheckboxGroup
            label="CLIENT"
            options={filterOptions.clients}
            selected={selectedClients}
            allSelected={clientsAllSelected}
            onToggle={onToggleClient}
            onToggleAll={() => {}}
          />
          <div className="filter-vertical-divider" />
          <FilterCheckboxGroup
            label="PROJECT"
            options={filterOptions.projects}
            selected={selectedProjects}
            allSelected={projectsAllSelected}
            onToggle={onToggleProject}
            onToggleAll={() => {}}
          />
          <div className="filter-vertical-divider" />
          <FilterCheckboxGroup
            label="TASK"
            options={statusOptions}
            selected={selectedStatuses}
            allSelected={statusesAllSelected}
            onToggle={onToggleStatus}
            onToggleAll={() => {}}
          />
        </div>
        <div className="filter-panel-divider" />
        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={onClearAll}>Clear All</button>
          <button className="filter-apply-btn" onClick={onApply}>
            Apply({activeFilterCount})
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorklistPage() {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<WorklistListParams>({ view: 'hierarchy', page: 1, page_size: 10 });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'hierarchy' | 'flat'>('hierarchy');
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(new Set());
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total_items: 0 });

  const loadData = useCallback(async (params: WorklistListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist(params);
      setData(response);
      setPagination({
        page: response.pagination.page,
        total_pages: response.pagination.total_pages,
        total_items: response.pagination.total_items
      });
      if (params.view === 'hierarchy') {
        const clientIds = response.data.map(c => c.client_id);
        setExpandedClients(new Set(clientIds));
        const projectIds = response.data.flatMap(c => c.projects.map(p => p.project_id));
        setExpandedProjects(new Set(projectIds));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filters();
      setFilterOptions(options);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: search || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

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

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'completed' });
      setToast({ message: 'Task marked as completed', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }));
  };

  const handleViewChange = (mode: 'hierarchy' | 'flat') => {
    setViewMode(mode);
    setFilters(prev => ({ ...prev, view: mode, page: 1 }));
  };

  const handleToggleClient = (id: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleProject = (id: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleStatus = (id: string) => {
    setSelectedStatuses(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClearFilters = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedStatuses(new Set());
  };

  const handleApplyFilters = () => {
    const newFilters: WorklistListParams = {
      ...filters,
      page: 1,
      client_id: selectedClients.size > 0 ? Array.from(selectedClients)[0] : undefined,
      project_id: selectedProjects.size > 0 ? Array.from(selectedProjects)[0] : undefined,
      status: selectedStatuses.size > 0 ? Array.from(selectedStatuses)[0] as TaskStatus : undefined
    };
    setFilters(newFilters);
    setFilterPanelOpen(false);
  };

  const activeFilterCount = selectedClients.size + selectedProjects.size + selectedStatuses.size;

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const getStatusLabel = (status: TaskStatus): string => {
    const labels: Record<TaskStatus, string> = {
      review: 'Review',
      approval: 'Approval',
      input_required: 'Input Required',
      completed: 'Completed'
    };
    return labels[status];
  };

  const renderTaskRow = (task: { task_id: string; task_name: string; status: TaskStatus; step_name: string }) => {
    const isCompleted = task.status === 'completed';
    return (
      <div key={task.task_id} className="task-row">
        <div className="task-step">{task.step_name}</div>
        <div className="task-name-cell">
          <span className={`task-status-dot ${task.status}`} />
          <span className="task-status-text">{getStatusLabel(task.status)}</span>
        </div>
        <div className="task-action-cell">
          {isCompleted ? (
            <span className="completed-badge">Completed</span>
          ) : (
            <button
              className="mark-completed-btn"
              onClick={() => handleMarkCompleted(task.task_id)}
              disabled={updatingTask === task.task_id}
            >
              {updatingTask === task.task_id ? 'Updating...' : 'Mark as Completed'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderProject = (project: WorklistClientItem['projects'][0]) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id}>
        <div className="project-row" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt=""
            className={`project-expand-icon ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="project-name">{project.project_name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </div>
        {isExpanded && (
          <>
            <div className="task-table-header">
              <span className="task-table-header-cell step">STEP</span>
              <span className="task-table-header-cell task">TASK</span>
              <span className="task-table-header-cell status">STATUS</span>
              <span className="task-table-header-cell action" />
            </div>
            {project.steps.flatMap(step =>
              step.tasks.map(task => renderTaskRow({ ...task, step_name: step.step_name }))
            )}
          </>
        )}
      </div>
    );
  };

  const renderClient = (client: WorklistClientItem) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id}>
        <div className="client-row" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt=""
            className={`expand-icon ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="client-name">{client.client_name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </div>
        {isExpanded && client.projects.map(project => renderProject(project))}
      </div>
    );
  };

  const renderFlatTableRow = (task: { task_id: string; task_name: string; status: TaskStatus; step_name: string; client_name?: string; project_name?: string }) => {
    const isCompleted = task.status === 'completed';
    return (
      <div key={task.task_id} className="flat-table-row">
        <div className="flat-cell client-cell">
          <span className="flat-cell-text-bold">{task.client_name || '-'}</span>
        </div>
        <div className="flat-cell project-cell">
          <span className="flat-cell-text">{task.project_name || '-'}</span>
        </div>
        <div className="flat-cell step-cell">
          <span className="flat-cell-text">{task.step_name}</span>
        </div>
        <div className="flat-cell task-cell">
          <span className={`task-status-dot ${task.status}`} />
          <span className="flat-cell-text-dark">{getStatusLabel(task.status)}</span>
        </div>
        <div className="flat-cell status-cell">
          {/* Status column kept for alignment */}
        </div>
        <div className="flat-cell action-cell">
          {isCompleted ? (
            <span className="completed-badge">
              Completed
              <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: '13px', height: '13px', marginLeft: '6px' }} />
            </span>
          ) : (
            <button
              className="mark-completed-btn"
              onClick={() => handleMarkCompleted(task.task_id)}
              disabled={updatingTask === task.task_id}
            >
              {updatingTask === task.task_id ? 'Updating...' : 'Mark as Completed'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const getAllTasksFlat = () => {
    if (!data) return [];
    const tasks: { task_id: string; task_name: string; status: TaskStatus; step_name: string; client_name?: string; project_name?: string }[] = [];
    data.data.forEach(client => {
      client.projects.forEach(project => {
        project.steps.forEach(step => {
          step.tasks.forEach(task => {
            tasks.push({
              ...task,
              client_name: client.client_name,
              project_name: project.project_name,
              step_name: step.step_name
            });
          });
        });
      });
    });
    return tasks;
  };

  const renderHierarchyView = () => (
    <div className="worklist-container">
      {data && data.data.length === 0 ? (
        <div className="empty-state">No tasks found.</div>
      ) : (
        data && data.data.map(client => renderClient(client))
      )}
    </div>
  );

  const renderFlatView = () => {
    const tasks = getAllTasksFlat();
    return (
      <div className="worklist-container flat-view">
        <div className="flat-table-header">
          <div className="flat-header-cell client-cell">
            <span>Client</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px', marginLeft: '6px' }} />
          </div>
          <div className="flat-header-cell project-cell">
            <span>Project</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px', marginLeft: '6px' }} />
          </div>
          <div className="flat-header-cell step-cell">
            <span>Step</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px', marginLeft: '6px' }} />
          </div>
          <div className="flat-header-cell task-cell">
            <span>Task</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px', marginLeft: '6px' }} />
          </div>
          <div className="flat-header-cell status-cell">
            <span>Status</span>
          </div>
          <div className="flat-header-cell action-cell" />
        </div>
        {tasks.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          tasks.map(task => renderFlatTableRow(task))
        )}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="toolbar-btn filter-btn" onClick={() => setFilterPanelOpen(true)}>
          <div className="filter-icon-container">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.5 2.25H1.5L7.5 9.345V14.25L10.5 15.75V9.345L16.5 2.25Z" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'hierarchy' ? 'active' : ''}`}
            onClick={() => handleViewChange('hierarchy')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="Hierarchy" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewChange('flat')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="Flat" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && data && (
        <>
          {viewMode === 'hierarchy' ? renderHierarchyView() : renderFlatView()}
          <div className="worklist-footer">
            <span className="footer-summary">
              Showing {((pagination.page - 1) * (filters.page_size || 10)) + 1}–{Math.min(pagination.page * (filters.page_size || 10), pagination.total_items)} of {pagination.total_items} results
            </span>
            <div className="page-size-selector">
              <span>Results per page</span>
              <select
                className="page-size-select"
                value={filters.page_size}
                onChange={handlePageSizeChange}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={pagination.page === 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" style={{ width: '16px', height: '16px' }} />
              </button>
              <button className={`pagination-page-btn ${pagination.page === 1 ? 'active' : ''}`} onClick={() => handlePageChange(1)}>1</button>
              {pagination.total_pages > 1 && (
                <button className={`pagination-page-btn ${pagination.page === 2 ? 'active' : ''}`} onClick={() => handlePageChange(2)}>2</button>
              )}
              <button
                className="pagination-btn"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          </div>
        </>
      )}
      {filterPanelOpen && (
        <FilterPanel
          filterOptions={filterOptions}
          selectedClients={selectedClients}
          selectedProjects={selectedProjects}
          selectedStatuses={selectedStatuses}
          onToggleClient={handleToggleClient}
          onToggleProject={handleToggleProject}
          onToggleStatus={handleToggleStatus}
          onClearAll={handleClearFilters}
          onApply={handleApplyFilters}
          onClose={() => setFilterPanelOpen(false)}
          activeFilterCount={activeFilterCount}
        />
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}