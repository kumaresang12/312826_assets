import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_flat, get_worklist_filter_options, complete_task } from '../api-client';
import type { WorklistItem, WorklistFilterOptions, WorklistListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<WorklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<WorklistListParams>({ page: 1, page_size: 10, sort_by: 'client_name', order: 'asc' });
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
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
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
          { id: '1', name: 'Apex Global' },
          { id: '2', name: 'Meridian Corp' },
          { id: '3', name: 'NovaTech' },
          { id: '4', name: 'Quantum Ltd' }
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
      const response = await get_worklist_flat(filters);
      setData(response.data);
      setPagination(response.pagination);
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = () => {
    setFilters(prev => ({ ...prev, search: search || undefined, page: 1 }));
  };
  const handleSort = (key: keyof WorklistItem) => {
    const sortKeyMap: Record<string, WorklistListParams['sort_by']> = {
      client_name: 'client_name',
      project_name: 'project_name',
      step_name: 'step_name',
      task_name: 'task_name',
      task_status: 'status'
    };
    const sortBy = sortKeyMap[key as string];
    if (!sortBy) return;
    setFilters(prev => ({
      ...prev,
      sort_by: sortBy,
      order: prev.sort_by === sortBy && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handleComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setData(prev => prev.map(item => item.task_id === taskId ? { ...item, task_status: 'Completed', can_complete: false } : item));
      setToast({ message: 'Task marked as completed' });
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setCompletingTask(null);
    }
  };
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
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
  const toggleAllClients = () => {
    if (tempSelectedClients.length === filterOptions?.clients.length) {
      setTempSelectedClients([]);
    } else {
      setTempSelectedClients(filterOptions?.clients.map(c => c.id) || []);
    }
  };
  const toggleAllProjects = () => {
    if (tempSelectedProjects.length === filterOptions?.projects.length) {
      setTempSelectedProjects([]);
    } else {
      setTempSelectedProjects(filterOptions?.projects.map(p => p.id) || []);
    }
  };
  const toggleAllTaskTypes = () => {
    if (tempSelectedTaskTypes.length === filterOptions?.task_types.length) {
      setTempSelectedTaskTypes([]);
    } else {
      setTempSelectedTaskTypes(filterOptions?.task_types || []);
    }
  };
  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    }
  };
  const columns: Column<WorklistItem>[] = [
    { key: 'client_name', header: 'Client', sortable: true, render: (v) => <span className="cell-client">{String(v)}</span> },
    { key: 'project_name', header: 'Project', sortable: true },
    { key: 'step_name', header: 'Step', sortable: true },
    { key: 'task_name', header: 'Task', sortable: true, render: (_, row) => (
      <div className="cell-status">
        <span className={`status-dot ${row.task_status === 'Review' ? 'review' : row.task_status === 'Approval' ? 'approval' : 'input-required'}`} />
        <span className="status-text">{row.task_status === 'Completed' ? 'Review' : row.task_status}</span>
      </div>
    )},
    { key: 'task_status', header: 'Status', render: (_, row) => (
      <div className="cell-action">
        {row.task_status === 'Completed' ? (
          <div className="completed-badge">
            <span className="completed-badge-text">Completed</span>
            <img src={`${BASE}/icons/svg-114.svg`} alt="" className="completed-badge-icon" />
          </div>
        ) : (
          <button 
            className="btn-mark-complete" 
            onClick={() => handleComplete(row.task_id)}
            disabled={completingTask === row.task_id || !row.can_complete}
          >
            {completingTask === row.task_id ? 'Completing…' : 'Mark as Completed'}
          </button>
        )}
      </div>
    )}
  ];
  const totalFiltersCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  return (
    <div className="worklist-page">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <button className="filter-btn" onClick={() => setIsFilterOpen(true)} type="button" style={{ borderColor: '#1B203C' }}>
          <img src={`${BASE}/icons/svg-109.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button 
            className={`view-toggle-btn${viewMode === 'flat' ? ' active' : ''}`} 
            onClick={() => handleViewToggle('flat')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button 
            className={`view-toggle-btn${viewMode === 'grouped' ? ' active' : ''}`} 
            onClick={() => handleViewToggle('grouped')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        <DataTable<WorklistItem>
          data={data}
          columns={columns}
          loading={loading}
          onSort={handleSort}
          sortBy={filters.sort_by === 'status' ? 'task_status' : filters.sort_by as keyof WorklistItem}
          sortOrder={filters.order}
        />
        {isFilterOpen && (
          <div className="filter-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-content">
              <div className="filter-dropdown-column">
                <div className="filter-column-title">CLIENT</div>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.length === filterOptions?.clients.length && filterOptions?.clients.length > 0}
                      onChange={toggleAllClients}
                    />
                    <span>All</span>
                  </label>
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
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.length === filterOptions?.projects.length && filterOptions?.projects.length > 0}
                      onChange={toggleAllProjects}
                    />
                    <span>All</span>
                  </label>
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
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.length === filterOptions?.task_types.length && filterOptions?.task_types.length > 0}
                      onChange={toggleAllTaskTypes}
                    />
                    <span>All</span>
                  </label>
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
          <span className="pagination-text">
            Showing {pagination.total_items > 0 ? startItem : 0}–{endItem} of {pagination.total_items} results
          </span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Results per page</span>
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
        <div className="pagination-controls">
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            type="button"
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {[...Array(pagination.total_pages)].map((_, i) => (
            <button
              key={i + 1}
              className={`pagination-page${pagination.page === i + 1 ? ' active' : ''}`}
              onClick={() => handlePageChange(i + 1)}
              type="button"
            >
              {i + 1}
            </button>
          )).slice(0, 5)}
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
            type="button"
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {toast && (
        <div className={`toast${toast.error ? ' error' : ''}`}>{toast.message}</div>
      )}
    </div>
  );
}