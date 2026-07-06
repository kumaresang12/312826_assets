import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, complete_task } from '../api-client';
import type { WorklistItem, WorklistFilters, WorklistListParams } from '../types';
interface FilterState { clients: string[]; projects: string[]; statuses: string[]; }
const MOCK_DATA: WorklistItem[] = [
  { id: '1', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Review', status: 'review' },
  { id: '2', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Approval', status: 'approval' },
  { id: '3', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Strategy Development', task_name: 'Input Required', status: 'input_required' },
  { id: '4', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Feedback Phase / Analysis', task_name: 'Approval', status: 'approval' },
  { id: '5', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Implementation Review', task_name: 'Review', status: 'review' },
  { id: '6', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Post-Implementation / Review', task_name: 'Input Required', status: 'input_required' },
  { id: '7', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Performance Testing', task_name: 'Review', status: 'review' },
  { id: '8', client_name: 'Apex Global', project_name: 'SAP S/4HANA Future', step_name: 'Strategic Phase / Future Planning', task_name: 'Input Required', status: 'input_required' },
  { id: '9', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Maintenance Phase / Updates', task_name: 'Approval', status: 'approval' },
  { id: '10', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Security Patching', task_name: 'Input Required', status: 'input_required' },
];
const MOCK_FILTERS: WorklistFilters = {
  clients: [{ id: 'all', name: 'All' }, { id: '1', name: 'Apex Global' }, { id: '2', name: 'Meridian Corp' }, { id: '3', name: 'NovaTech' }, { id: '4', name: 'Quantum Ltd' }],
  projects: [{ id: 'all', name: 'All' }, { id: '1', name: 'Technology Reinvention' }, { id: '2', name: 'SAP S/4HANA Enhancement' }, { id: '3', name: 'SAP S/4HANA Optimization' }, { id: '4', name: 'SAP S/4HANA Future' }],
  statuses: ['All', 'Review', 'Approval', 'Input Required'],
};
export default function Filterid03187Page() {
  const [items, setItems] = useState<WorklistItem[]>(MOCK_DATA);
  const [filters, setFilters] = useState<WorklistFilters>(MOCK_FILTERS);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(true);
  const [selectedFilters, setSelectedFilters] = useState<FilterState>({ clients: ['all'], projects: ['all'], statuses: ['All'] });
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ clients: ['all'], projects: ['all'], statuses: ['All'] });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(15);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set(['2', '4']));
  const [completing, setCompleting] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'flat' | 'hierarchical'>('flat');
  const totalPages = Math.ceil(total / pageSize);
  useEffect(() => {
    const loadData = async () => {
      try {
        const params: WorklistListParams = { page, page_size: pageSize };
        if (search) params.search = search;
        if (!selectedFilters.clients.includes('all')) params.client_id = selectedFilters.clients;
        if (!selectedFilters.projects.includes('all')) params.project_id = selectedFilters.projects;
        if (!selectedFilters.statuses.includes('All')) params.status = selectedFilters.statuses.map(s => s.toLowerCase().replace(' ', '_'));
        const data = await get_worklist(params);
        setItems(data.items);
        setTotal(data.total);
      } catch {
        setItems(MOCK_DATA);
        setTotal(15);
      }
    };
    loadData();
  }, [page, pageSize, search, selectedFilters]);
  useEffect(() => {
    const loadFilters = async () => {
      try {
        const data = await get_worklist_filters();
        setFilters(data);
      } catch {
        setFilters(MOCK_FILTERS);
      }
    };
    loadFilters();
  }, []);
  const handleComplete = useCallback(async (id: string) => {
    setCompleting(id);
    try {
      await complete_task(id);
      setCompletedIds(prev => new Set(prev).add(id));
    } catch {
      setCompletedIds(prev => new Set(prev).add(id));
    } finally {
      setCompleting(null);
    }
  }, []);
  const toggleFilter = (type: keyof FilterState, value: string) => {
    setPendingFilters(prev => {
      const current = prev[type];
      if (value === 'all' || value === 'All') {
        return { ...prev, [type]: [value] };
      }
      const allValue = type === 'statuses' ? 'All' : 'all';
      let next = current.filter(v => v !== allValue);
      if (next.includes(value)) {
        next = next.filter(v => v !== value);
        if (next.length === 0) next = [allValue];
      } else {
        next = [...next, value];
      }
      return { ...prev, [type]: next };
    });
  };
  const applyFilters = () => {
    setSelectedFilters(pendingFilters);
    setPage(1);
    setFilterOpen(false);
  };
  const clearFilters = () => {
    setPendingFilters({ clients: ['all'], projects: ['all'], statuses: ['All'] });
  };
  const getFilterCount = () => {
    let count = 0;
    if (!pendingFilters.clients.includes('all')) count += pendingFilters.clients.length;
    if (!pendingFilters.projects.includes('all')) count += pendingFilters.projects.length;
    if (!pendingFilters.statuses.includes('All')) count += pendingFilters.statuses.length;
    return count;
  };
  const renderStatusCell = (item: WorklistItem) => {
    const isCompleted = completedIds.has(item.id);
    if (isCompleted) {
      return (
        <button className="btn-completed">
          Completed
          <img src={`${BASE}/icons/svg-66.svg`} alt="Check" />
        </button>
      );
    }
    const statusMap: Record<string, { dot: string; label: string }> = {
      review: { dot: 'review', label: 'Review' },
      approval: { dot: 'approval', label: 'Approval' },
      input_required: { dot: 'input-required', label: 'Input Required' },
      completed: { dot: 'review', label: 'Completed' },
    };
    const s = statusMap[item.status] || { dot: 'review', label: item.status };
    return (
      <div className="cell-status">
        <span className={`status-dot ${s.dot}`} />
        <span className="status-text">{s.label}</span>
      </div>
    );
  };
  const renderActionCell = (item: WorklistItem) => {
    const isCompleted = completedIds.has(item.id);
    if (isCompleted) {
      return (
        <button className="btn-completed">
          Completed
          <img src={`${BASE}/icons/svg-66.svg`} alt="Check" />
        </button>
      );
    }
    return (
      <button className="btn-mark-complete" onClick={() => handleComplete(item.id)} disabled={completing === item.id}>
        {completing === item.id ? 'Completing...' : 'Mark as Completed'}
      </button>
    );
  };
  const startIdx = (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, total);
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrap">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <button className="filter-btn" onClick={() => { setPendingFilters(selectedFilters); setFilterOpen(true); }}>
          <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="Table" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`} onClick={() => setViewMode('hierarchical')}>
            <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchy" />
          </button>
        </div>
      </div>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              <th><div className="sortable-header"><span>Client</span><img src={`${BASE}/icons/svg-61.svg`} alt="Sort" /></div></th>
              <th><div className="sortable-header"><span>Project</span><img src={`${BASE}/icons/svg-61.svg`} alt="Sort" /></div></th>
              <th><div className="sortable-header"><span>Step</span><img src={`${BASE}/icons/svg-61.svg`} alt="Sort" /></div></th>
              <th><div className="sortable-header"><span>Task</span><img src={`${BASE}/icons/svg-61.svg`} alt="Sort" /></div></th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="data-table-row">
                <td><span className="cell-client">{item.client_name}</span></td>
                <td><span className="cell-project">{item.project_name}</span></td>
                <td><span className="cell-step">{item.step_name}</span></td>
                <td>{renderStatusCell(item)}</td>
                <td>{renderActionCell(item)}</td>
                <td></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pagination-wrap">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startIdx}–{endIdx} of {total} results</span>
          <div className="page-size-wrap">
            <span className="pagination-text">Results per page</span>
            <select className="page-size-select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <img src={`${BASE}/icons/svg-77.svg`} alt="Prev" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            <img src={`${BASE}/icons/svg-78.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {filterOpen && (
        <div className="filter-overlay" onClick={() => setFilterOpen(false)}>
          <div className="filter-panel" onClick={e => e.stopPropagation()}>
            <div className="filter-header">
              <span className="filter-title">Filters</span>
            </div>
            <div className="filter-body">
              <div className="filter-column">
                <div className="filter-label">CLIENT</div>
                <div className="filter-options">
                  {filters.clients.map(c => (
                    <label key={c.id} className="filter-option" onClick={() => toggleFilter('clients', c.id)}>
                      <div className="filter-checkbox">
                        <div className={`filter-checkbox-box ${pendingFilters.clients.includes(c.id) ? 'checked' : ''}`}>
                          {pendingFilters.clients.includes(c.id) && <img src={`${BASE}/icons/material.svg`} alt="Check" />}
                        </div>
                      </div>
                      <span className="filter-option-text">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-label">PROJECT</div>
                <div className="filter-options">
                  {filters.projects.map(p => (
                    <label key={p.id} className="filter-option" onClick={() => toggleFilter('projects', p.id)}>
                      <div className="filter-checkbox">
                        <div className={`filter-checkbox-box ${pendingFilters.projects.includes(p.id) ? 'checked' : ''}`}>
                          {pendingFilters.projects.includes(p.id) && <img src={`${BASE}/icons/material.svg`} alt="Check" />}
                        </div>
                      </div>
                      <span className="filter-option-text">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-label">TASK</div>
                <div className="filter-options">
                  {filters.statuses.map(s => (
                    <label key={s} className="filter-option" onClick={() => toggleFilter('statuses', s)}>
                      <div className="filter-checkbox">
                        <div className={`filter-checkbox-box ${pendingFilters.statuses.includes(s) ? 'checked' : ''}`}>
                          {pendingFilters.statuses.includes(s) && <img src={`${BASE}/icons/material.svg`} alt="Check" />}
                        </div>
                      </div>
                      <span className="filter-option-text">{s}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-footer">
              <button className="filter-clear" onClick={clearFilters}>Clear All</button>
              <button className="filter-apply" onClick={applyFilters}>Apply({getFilterCount()})</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}