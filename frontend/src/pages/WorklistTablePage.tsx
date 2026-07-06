import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_filters, complete_task } from '../api-client';
import type { FiltersResponse } from '../types';

interface FlatTask {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_name: string;
  status: 'Review' | 'Approval' | 'Input Required' | 'Completed';
}

interface FlatWorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

const MOCK_TASKS: FlatTask[] = [
  { id: 't1', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Review', status: 'Review' },
  { id: 't2', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Approval', status: 'Completed' },
  { id: 't3', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Strategy Development', task_name: 'Input Required', status: 'Input Required' },
  { id: 't4', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Feedback Phase / Analysis', task_name: 'Approval', status: 'Completed' },
  { id: 't5', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Implementation Review', task_name: 'Review', status: 'Review' },
  { id: 't6', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Post-Implementation / Review', task_name: 'Input Required', status: 'Input Required' },
  { id: 't7', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Performance Testing', task_name: 'Review', status: 'Review' },
  { id: 't8', client_name: 'Apex Global', project_name: 'SAP S/4HANA Future', step_name: 'Strategic Phase / Future Planning', task_name: 'Input Required', status: 'Input Required' },
  { id: 't9', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Maintenance Phase / Updates', task_name: 'Approval', status: 'Approval' },
  { id: 't10', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Security Patching', task_name: 'Input Required', status: 'Input Required' },
];

export default function WorklistTablePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<FlatTask[]>([]);
  const [filters, setFilters] = useState<FiltersResponse | null>(null);
  const [search, setSearch] = useState('');
  const [params, setParams] = useState<FlatWorklistParams>({ page: 1, page_size: 10 });
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [totalResults] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_filters();
      setFilters(data);
    } catch {
      setFilters({
        clients: [
          { id: 'c1', name: 'Blue Wave' },
          { id: 'c2', name: 'Apex Global' },
          { id: 'c3', name: 'Meridian Corp' },
          { id: 'c4', name: 'NovaTech' },
          { id: 'c5', name: 'Quantum Ltd' },
        ],
        projects: [
          { id: 'p1', name: 'Technology Reinvention' },
          { id: 'p2', name: 'SAP S/4HANA Enhancement' },
          { id: 'p3', name: 'SAP S/4HANA Optimization' },
          { id: 'p4', name: 'SAP S/4HANA Future' },
        ],
        statuses: ['Review', 'Approval', 'Input Required'],
      });
    }
  }, []);

  const loadTasks = useCallback(async (_params: FlatWorklistParams = {}) => {
    setLoading(true);
    try {
      await new Promise(r => setTimeout(r, 300));
      setTasks(MOCK_TASKS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFilters();
    loadTasks(params);
  }, [loadFilters, loadTasks, params]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setParams(p => ({ ...p, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
    setParams(p => ({ ...p, sort_by: column, order: sortBy === column && sortOrder === 'asc' ? 'desc' : 'asc' }));
  };

  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Completed' as const } : t));
    } catch {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Completed' as const } : t));
    } finally {
      setCompletingTask(null);
    }
  };

  const handleViewToggle = () => {
    navigate('/worklist');
  };

  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev =>
      prev.includes(clientId) ? prev.filter(c => c !== clientId) : [...prev, clientId]
    );
  };

  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev =>
      prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]
    );
  };

  const toggleStatusFilter = (status: string) => {
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const handleApplyFilters = () => {
    setParams(p => ({
      ...p,
      client_id: selectedClients.length > 0 ? selectedClients : undefined,
      project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      page: 1,
    }));
    setFilterPanelOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedStatuses([]);
  };

  const activeFilterCount = selectedClients.length + selectedProjects.length + selectedStatuses.length;

  const allClientsSelected = filters?.clients.length === selectedClients.length && selectedClients.length > 0;
  const allProjectsSelected = filters?.projects.length === selectedProjects.length && selectedProjects.length > 0;
  const allStatusesSelected = filters?.statuses.length === selectedStatuses.length && selectedStatuses.length > 0;

  const handleSelectAllClients = () => {
    if (allClientsSelected) {
      setSelectedClients([]);
    } else {
      setSelectedClients(filters?.clients.map(c => c.id) || []);
    }
  };

  const handleSelectAllProjects = () => {
    if (allProjectsSelected) {
      setSelectedProjects([]);
    } else {
      setSelectedProjects(filters?.projects.map(p => p.id) || []);
    }
  };

  const handleSelectAllStatuses = () => {
    if (allStatusesSelected) {
      setSelectedStatuses([]);
    } else {
      setSelectedStatuses(filters?.statuses || []);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setParams(p => ({ ...p, page }));
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value);
    setPageSize(size);
    setCurrentPage(1);
    setParams(p => ({ ...p, page_size: size, page: 1 }));
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'Review': return 'var(--color-teal)';
      case 'Approval': return 'var(--color-purple)';
      case 'Input Required': return 'var(--color-red)';
      default: return 'var(--color-teal)';
    }
  };

  const totalPages = Math.ceil(totalResults / pageSize);

  if (loading && tasks.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }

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
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn" title="Filter" onClick={() => setFilterPanelOpen(true)}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active" title="Flat view">
            <img src={`${BASE}/icons/svg-59.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={handleViewToggle} title="Hierarchical view">
            <img src={`${BASE}/icons/svg-60.svg`} alt="hierarchy" />
          </button>
        </div>
      </div>
      <div className="flat-table-container">
        <div className="flat-table-header">
          <button className="flat-table-header-cell client-col" onClick={() => handleSort('client_name')}>
            Client
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
          </button>
          <button className="flat-table-header-cell project-col" onClick={() => handleSort('project_name')}>
            Project
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
          </button>
          <button className="flat-table-header-cell step-col" onClick={() => handleSort('step_name')}>
            Step
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
          </button>
          <button className="flat-table-header-cell task-col" onClick={() => handleSort('task_name')}>
            Task
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
          </button>
          <div className="flat-table-header-cell status-col">Status</div>
          <div className="flat-table-header-cell action-col" />
        </div>
        {tasks.map(task => (
          <div key={task.id} className="flat-table-row">
            <div className="flat-table-cell client-col">
              <span className="cell-client-name">{task.client_name}</span>
            </div>
            <div className="flat-table-cell project-col">
              <span className="cell-project-name">{task.project_name}</span>
            </div>
            <div className="flat-table-cell step-col">
              <span className="cell-step-name">{task.step_name}</span>
            </div>
            <div className="flat-table-cell task-col">
              <span className="cell-status-dot" style={{ background: getStatusDotColor(task.status === 'Completed' ? 'Review' : task.status) }} />
              <span className="cell-task-name">{task.status === 'Completed' ? 'Review' : task.status}</span>
            </div>
            <div className="flat-table-cell status-col">
              {task.status === 'Completed' ? (
                <span className="completed-badge-flat">
                  Completed
                  <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: '13px', height: '13px' }} />
                </span>
              ) : (
                <button
                  className="mark-complete-btn-flat"
                  onClick={() => handleMarkComplete(task.id)}
                  disabled={completingTask === task.id}
                >
                  {completingTask === task.id ? 'Completing…' : 'Mark as Completed'}
                </button>
              )}
            </div>
            <div className="flat-table-cell action-col" />
          </div>
        ))}
      </div>
      <div className="worklist-footer">
        <div className="worklist-summary">
          <span className="worklist-summary-text">
            Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, totalResults)} of {totalResults} results
          </span>
          <div className="worklist-page-size">
            <span className="worklist-page-size-label">Results per page</span>
            <select className="worklist-page-size-select" value={pageSize} onChange={handlePageSizeChange}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn prev"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: '16px', height: '16px' }} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`pagination-btn page ${currentPage === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              {page}
            </button>
          ))}
          <button
            className="pagination-btn next"
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>
      {filterPanelOpen && (
        <div className="filter-overlay" onClick={() => setFilterPanelOpen(false)}>
          <div className="filter-panel" onClick={e => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-content">
              <div className="filter-section filter-section-client">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-checkboxes">
                  <label className="filter-checkbox-item" onClick={handleSelectAllClients}>
                    <span className={`filter-checkbox ${allClientsSelected ? 'checked' : ''}`}>
                      {allClientsSelected && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox-item" onClick={() => toggleClientFilter(client.id)}>
                      <span className={`filter-checkbox ${selectedClients.includes(client.id) ? 'checked' : ''}`}>
                        {selectedClients.includes(client.id) && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </span>
                      <span className="filter-checkbox-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section-divider-vertical" />
              <div className="filter-section filter-section-project">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-checkboxes">
                  <label className="filter-checkbox-item" onClick={handleSelectAllProjects}>
                    <span className={`filter-checkbox ${allProjectsSelected ? 'checked' : ''}`}>
                      {allProjectsSelected && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox-item" onClick={() => toggleProjectFilter(project.id)}>
                      <span className={`filter-checkbox ${selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                        {selectedProjects.includes(project.id) && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </span>
                      <span className="filter-checkbox-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section-divider-vertical" />
              <div className="filter-section filter-section-task">
                <span className="filter-section-label">TASK</span>
                <div className="filter-checkboxes">
                  <label className="filter-checkbox-item" onClick={handleSelectAllStatuses}>
                    <span className={`filter-checkbox ${allStatusesSelected ? 'checked' : ''}`}>
                      {allStatusesSelected && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.statuses.map(status => (
                    <label key={status} className="filter-checkbox-item" onClick={() => toggleStatusFilter(status)}>
                      <span className={`filter-checkbox ${selectedStatuses.includes(status) ? 'checked' : ''}`}>
                        {selectedStatuses.includes(status) && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </span>
                      <span className="filter-checkbox-label">{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-actions">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}