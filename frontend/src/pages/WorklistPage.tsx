import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  WorklistTaskResponse,
  WorklistTaskListResponse,
  WorklistGroupedResponse,
  WorklistGroupedClient,
  WorklistFiltersResponse,
  WorklistTaskListParams,
  WorklistGroupedParams,
  FilterOption
} from '../types';
import {
  get_worklist_tasks,
  get_worklist_tasks_grouped,
  get_worklist_filters,
  update_task_status,
  BASE
} from '../api-client';

type ViewMode = 'flat' | 'grouped';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

const TASK_TYPE_LABELS: Record<string, string> = {
  review: 'Review',
  approval: 'Approval',
  input_required: 'Input Required'
};

const TASK_TYPE_COLORS: Record<string, string> = {
  review: '#59C0B7',
  approval: '#8C47D1',
  input_required: '#DD3C3C'
};

export default function WorklistPage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>('flat');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<WorklistTaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<WorklistGroupedResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<WorklistTaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [searchValue, setSearchValue] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_worklist_filters();
      setFilterOptions(data);
    } catch (e) {
      console.error('Failed to load filters', e);
    }
  }, []);

  const loadFlatTasks = useCallback(async (params: WorklistTaskListParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const data: WorklistTaskListResponse = await get_worklist_tasks(params);
      setTasks(data.items);
      setPagination(data.pagination);
    } catch (e) {
      setError((e as Error).message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadGroupedTasks = useCallback(async (params: WorklistGroupedParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await get_worklist_tasks_grouped(params);
      setGroupedData(data);
      const allClientIds = new Set(data.clients.map(c => c.client_id));
      setExpandedClients(allClientIds);
    } catch (e) {
      setError((e as Error).message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    const params: WorklistTaskListParams = {
      ...filters,
      search: searchValue || undefined,
      client_id: selectedClients.length > 0 ? selectedClients : undefined,
      project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
      task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
    };
    if (viewMode === 'flat') {
      loadFlatTasks(params);
    } else {
      const groupedParams: WorklistGroupedParams = {
        search: searchValue || undefined,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
      };
      loadGroupedTasks(groupedParams);
    }
  }, [filters, viewMode, searchValue, selectedClients, selectedProjects, selectedTaskTypes, loadFlatTasks, loadGroupedTasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (viewMode === 'flat') {
        const params: WorklistTaskListParams = {
          ...filters,
          search: searchValue || undefined,
          client_id: selectedClients.length > 0 ? selectedClients : undefined,
          project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
          task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
        };
        get_worklist_tasks(params).then(data => {
          setTasks(data.items);
          setPagination(data.pagination);
        }).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, viewMode, searchValue, selectedClients, selectedProjects, selectedTaskTypes]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: SortField) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field,
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }));
  };

  const handleToggleStatus = async (task: WorklistTaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else {
        const params: WorklistGroupedParams = {
          search: searchValue || undefined,
          client_id: selectedClients.length > 0 ? selectedClients : undefined,
          project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
          task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
        };
        loadGroupedTasks(params);
      }
    } catch (e) {
      console.error('Failed to update status', e);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
  };

  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const applyFilters = () => {
    setFilters(prev => ({ ...prev, page: 1 }));
    setFilterPanelOpen(false);
  };

  const clearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
    setSearchValue('');
    setFilters({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
    setFilterPanelOpen(false);
  };

  const hasActiveFilters = searchValue || selectedClients.length > 0 || selectedProjects.length > 0 || selectedTaskTypes.length > 0;

  const renderSortIcon = (field: SortField) => (
    <img
      src={`${BASE}/icons/button-2.svg`}
      alt="sort"
      style={{
        width: 12,
        height: 12,
        opacity: filters.sort_by === field ? 1 : 0.5,
        transform: filters.sort_by === field && filters.order === 'asc' ? 'rotate(180deg)' : 'none'
      }}
    />
  );

  const renderTaskTypeBadge = (taskType: string) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: TASK_TYPE_COLORS[taskType] || '#6B7280' }} />
      <span style={{ fontSize: 13, color: '#1B203C' }}>{TASK_TYPE_LABELS[taskType] || taskType}</span>
    </span>
  );

  const renderStatusButton = (task: WorklistTaskResponse) => {
    const isUpdating = updatingTaskId === task.id;
    if (task.status === 'completed') {
      return (
        <button
          onClick={(e) => { e.stopPropagation(); handleToggleStatus(task); }}
          disabled={isUpdating}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            background: 'rgba(89, 192, 183, 0.12)',
            border: 'none',
            borderRadius: 8,
            cursor: isUpdating ? 'not-allowed' : 'pointer',
            opacity: isUpdating ? 0.6 : 1
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 500, color: '#59C0B7' }}>{isUpdating ? 'Updating…' : 'Completed'}</span>
          {!isUpdating && <img src={`${BASE}/icons/container-1.svg`} alt="completed" style={{ width: 13, height: 13 }} />}
        </button>
      );
    }
    return (
      <button
        onClick={(e) => { e.stopPropagation(); handleToggleStatus(task); }}
        disabled={isUpdating}
        style={{
          padding: '4px 10px',
          background: 'transparent',
          border: '1px solid #E1E6EA',
          borderRadius: 8,
          cursor: isUpdating ? 'not-allowed' : 'pointer',
          fontSize: 12,
          fontWeight: 500,
          color: '#75787A',
          opacity: isUpdating ? 0.6 : 1
        }}
      >
        {isUpdating ? 'Updating…' : 'Mark as Completed'}
      </button>
    );
  };

  const renderFlatTable = () => (
    <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 16, padding: '10px 16px', background: 'rgba(243, 245, 247, 0.30)', borderBottom: '1px solid #E1E6EA' }}>
        <button onClick={() => handleSort('client_name')} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', width: 265, padding: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Client</span>
          {renderSortIcon('client_name')}
        </button>
        <button onClick={() => handleSort('project_name')} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', width: 265, padding: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Project</span>
          {renderSortIcon('project_name')}
        </button>
        <button onClick={() => handleSort('step_name')} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', width: 221, padding: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Step</span>
          {renderSortIcon('step_name')}
        </button>
        <button onClick={() => handleSort('task_type')} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', width: 220, padding: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Task</span>
          {renderSortIcon('task_type')}
        </button>
        <div style={{ width: 160, fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Status</div>
        <div style={{ width: 40 }} />
      </div>
      {tasks.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#75787A' }}>
          {hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
        </div>
      ) : (
        tasks.map(task => (
          <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px', borderBottom: '1px solid #E1E6EA' }}>
            <div style={{ width: 265 }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: '#1B203C' }}>{task.client_name}</span>
            </div>
            <div style={{ width: 265 }}>
              <span style={{ fontSize: 13, color: '#75787A' }}>{task.project_name}</span>
            </div>
            <div style={{ width: 221 }}>
              <span style={{ fontSize: 13, color: '#75787A' }}>{task.step_name}</span>
            </div>
            <div style={{ width: 220 }}>{renderTaskTypeBadge(task.task_type)}</div>
            <div style={{ width: 160 }}>{renderStatusButton(task)}</div>
            <button
              onClick={() => navigate(`/projects/${task.project_id}`)}
              style={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                borderRadius: 8,
                opacity: 0
              }}
            >
              <img src={`${BASE}/icons/button-17.svg`} alt="navigate" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        ))
      )}
    </div>
  );

  const renderGroupedView = () => {
    if (!groupedData) return null;
    if (groupedData.clients.length === 0) {
      return (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, padding: 40, textAlign: 'center', color: '#75787A' }}>
          {hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
        </div>
      );
    }
    return (
      <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, overflow: 'hidden' }}>
        {groupedData.clients.map((client: WorklistGroupedClient) => (
          <div key={client.client_id} style={{ borderBottom: '1px solid #E1E6EA' }}>
            <button
              onClick={() => toggleClientExpand(client.client_id)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px',
                background: 'rgba(243, 245, 247, 0.30)',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 500, color: '#1B203C' }}>{client.client_name}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#75787A' }}>{client.task_count} tasks</span>
                <img
                  src={`${BASE}/icons/button-21.svg`}
                  alt="expand"
                  style={{ width: 14, height: 14, transform: expandedClients.has(client.client_id) ? 'rotate(180deg)' : 'none' }}
                />
              </span>
            </button>
            {expandedClients.has(client.client_id) && client.projects.map(project => (
              <div key={project.project_id} style={{ paddingLeft: 24 }}>
                <button
                  onClick={() => toggleProjectExpand(project.project_id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    borderBottom: '1px solid #E1E6EA'
                  }}
                >
                  <span style={{ fontSize: 13, color: '#75787A' }}>{project.project_name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#75787A' }}>{project.task_count} tasks</span>
                    <img
                      src={`${BASE}/icons/button-21.svg`}
                      alt="expand"
                      style={{ width: 14, height: 14, transform: expandedProjects.has(project.project_id) ? 'rotate(180deg)' : 'none' }}
                    />
                  </span>
                </button>
                {expandedProjects.has(project.project_id) && project.tasks.map(task => (
                  <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px 12px 48px', borderBottom: '1px solid #E1E6EA' }}>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 13, color: '#75787A' }}>{task.step_name}</span>
                    </div>
                    <div style={{ width: 150 }}>{renderTaskTypeBadge(task.task_type)}</div>
                    <div style={{ width: 140 }}>
                      {renderStatusButton({ ...task, client_id: client.client_id, client_name: client.client_name, project_id: project.project_id, project_name: project.project_name, journey_id: null, journey_name: null, completed_at: null, created_at: task.assigned_at, updated_at: task.assigned_at } as WorklistTaskResponse)}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };

  const renderPagination = () => {
    if (viewMode !== 'flat') return null;
    const pages = [];
    for (let i = 1; i <= pagination.total_pages; i++) {
      pages.push(i);
    }
    const startItem = (pagination.page - 1) * pagination.page_size + 1;
    const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: '#75787A' }}>Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 13, color: '#75787A' }}>Results per page</span>
            <select
              value={pagination.page_size}
              onChange={handlePageSizeChange}
              style={{
                padding: '6px 29px 6px 9px',
                background: '#FCFCFC',
                border: '1px solid #E1E6EA',
                borderRadius: 8,
                fontSize: 13,
                color: '#1B203C',
                cursor: 'pointer',
                appearance: 'none',
                backgroundImage: `url(${BASE}/icons/image-fill.svg)`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 9px center',
                backgroundSize: '12px'
              }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            style={{
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer',
              opacity: pagination.page <= 1 ? 0.4 : 1
            }}
          >
            <img src={`${BASE}/icons/button-16.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          {pages.slice(0, 5).map(p => (
            <button
              key={p}
              onClick={() => handlePageChange(p)}
              style={{
                width: 36,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: pagination.page === p ? '#1B203C' : '#FCFCFC',
                border: pagination.page === p ? 'none' : '1px solid #E1E6EA',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                color: pagination.page === p ? '#FCFCFC' : '#75787A'
              }}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
            style={{
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: pagination.page >= pagination.total_pages ? 'not-allowed' : 'pointer',
              opacity: pagination.page >= pagination.total_pages ? 0.4 : 1
            }}
          >
            <img src={`${BASE}/icons/button-17.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    );
  };

  const renderFilterPanel = () => {
    if (!filterPanelOpen) return null;
    return (
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ width: 320, background: '#FFFFFF', height: '100%', padding: 24, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <span style={{ fontSize: 18, fontWeight: 500, color: '#1B203C' }}>Filters</span>
            <button onClick={() => setFilterPanelOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 20, color: '#75787A' }}>×</button>
          </div>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 8 }}>Client</div>
            {filterOptions?.clients.map((opt: FilterOption) => (
              <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedClients.includes(opt.id)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedClients(prev => [...prev, opt.id]);
                    else setSelectedClients(prev => prev.filter(id => id !== opt.id));
                  }}
                />
                <span style={{ fontSize: 13, color: '#75787A' }}>{opt.name}</span>
              </label>
            ))}
          </div>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 8 }}>Project</div>
            {filterOptions?.projects.map((opt: FilterOption) => (
              <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedProjects.includes(opt.id)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedProjects(prev => [...prev, opt.id]);
                    else setSelectedProjects(prev => prev.filter(id => id !== opt.id));
                  }}
                />
                <span style={{ fontSize: 13, color: '#75787A' }}>{opt.name}</span>
              </label>
            ))}
          </div>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 8 }}>Task Type</div>
            {filterOptions?.task_types.map((type: string) => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedTaskTypes.includes(type)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedTaskTypes(prev => [...prev, type]);
                    else setSelectedTaskTypes(prev => prev.filter(t => t !== type));
                  }}
                />
                <span style={{ fontSize: 13, color: '#75787A' }}>{TASK_TYPE_LABELS[type] || type}</span>
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={clearFilters} style={{ flex: 1, padding: '10px', border: '1px solid #E1E6EA', borderRadius: 8, background: '#FCFCFC', cursor: 'pointer', fontSize: 14, color: '#75787A' }}>Clear</button>
            <button onClick={applyFilters} style={{ flex: 1, padding: '10px', border: 'none', borderRadius: 8, background: '#1B203C', cursor: 'pointer', fontSize: 14, color: '#FFFFFF' }}>Apply</button>
          </div>
        </div>
      </div>
    );
  };

  const renderSkeleton = () => (
    <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, overflow: 'hidden' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} style={{ display: 'flex', gap: 16, padding: 16, borderBottom: '1px solid #E1E6EA' }}>
          <div className="skeleton" style={{ width: 265, height: 20 }} />
          <div className="skeleton" style={{ width: 265, height: 20 }} />
          <div className="skeleton" style={{ width: 221, height: 20 }} />
          <div className="skeleton" style={{ width: 220, height: 20 }} />
          <div className="skeleton" style={{ width: 134, height: 28 }} />
        </div>
      ))}
    </div>
  );

  if (error) {
    return (
      <div style={{ width: '100%', maxWidth: 1282, padding: '64px 8px 0' }}>
        <div style={{ marginBottom: 16 }}>
          <h1 style={{ fontSize: 24, fontWeight: 500, color: '#1B203C', marginBottom: 2 }}>My Worklist</h1>
          <p style={{ fontSize: 14, color: '#75787A' }}>Tasks assigned to you across all projects</p>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <p style={{ color: '#DD3C3C', marginBottom: 16 }}>Unable to load tasks. Please try again.</p>
          <button
            onClick={() => {
              setError(null);
              const params: WorklistTaskListParams = { ...filters, search: searchValue || undefined };
              loadFlatTasks(params);
            }}
            style={{ padding: '10px 20px', background: '#1B203C', color: '#FFFFFF', border: 'none', borderRadius: 8, cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: 1282, padding: '64px 8px 0' }}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 500, color: '#1B203C', marginBottom: 2, lineHeight: '32px' }}>My Worklist</h1>
        <p style={{ fontSize: 14, color: '#75787A', lineHeight: '20px' }}>Tasks assigned to you across all projects</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={searchValue}
            onChange={handleSearchChange}
            style={{
              width: '100%',
              height: 44,
              padding: '13px 16px 13px 40px',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              fontSize: 14,
              color: '#1B203C',
              outline: 'none'
            }}
          />
          <img src={`${BASE}/icons/container.svg`} alt="search" style={{ position: 'absolute', left: 14, top: 14, width: 16, height: 16 }} />
        </div>
        <button
          onClick={() => setFilterPanelOpen(true)}
          style={{
            width: 44,
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#FCFCFC',
            border: '1px solid #E1E6EA',
            borderRadius: 8,
            cursor: 'pointer'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 4H16M4 9H14M6 14H12" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div style={{ display: 'flex', border: '1px solid #E1E6EA', borderRadius: 8, overflow: 'hidden' }}>
          <button
            onClick={() => handleViewModeChange('flat')}
            style={{
              width: 40,
              height: 42,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: viewMode === 'flat' ? 'rgba(27, 32, 60, 0.10)' : '#FCFCFC',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <img src={`${BASE}/icons/button.svg`} alt="flat" style={{ width: 16, height: 16 }} />
          </button>
          <div style={{ width: 1, background: '#E1E6EA' }} />
          <button
            onClick={() => handleViewModeChange('grouped')}
            style={{
              width: 40,
              height: 42,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: viewMode === 'grouped' ? 'rgba(27, 32, 60, 0.10)' : '#FCFCFC',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <img src={`${BASE}/icons/button-1.svg`} alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {isLoading ? renderSkeleton() : viewMode === 'flat' ? renderFlatTable() : renderGroupedView()}
      {renderPagination()}
      {renderFilterPanel()}
    </div>
  );
}