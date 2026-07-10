import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, complete_task } from '../api-client';
import type { WorklistItemResponse, WorklistListParams, PaginationMeta, TaskStatus } from '../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pending',
  input_required: 'Input Required',
  in_review: 'Review',
  approval: 'Approval',
  completed: 'Completed',
};

const WorklistPage: React.FC = () => {
  const [items, setItems] = useState<WorklistItemResponse[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<WorklistListParams>({ page: 1, page_size: 10 });
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [pageSizeOpen, setPageSizeOpen] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: WorklistListParams) => {
    setLoading(true);
    try {
      const res = await get_worklist(params);
      setItems(res.items);
      setPagination(res.pagination);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: string) => {
    const sortField = field as WorklistListParams['sort_by'];
    setFilters(prev => ({
      ...prev,
      sort_by: sortField,
      order: prev.sort_by === sortField && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handleComplete = async (id: string) => {
    setCompleting(id);
    try {
      await complete_task(id);
      setItems(prev => prev.map(item => item.id === id ? { ...item, task_status: 'completed' as TaskStatus } : item));
    } catch (e) {
      console.error(e);
    } finally {
      setCompleting(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (size: number) => {
    setFilters(prev => ({ ...prev, page_size: size, page: 1 }));
    setPageSizeOpen(false);
  };

  const startItem = ((pagination.page - 1) * pagination.page_size) + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <>
      <div className="content-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-filter-row">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchInput}
              onChange={e => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn">
            <img src={`${BASE}/icons/svg-27.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="export-btns">
            <button className="export-btn active">
              <img src={`${BASE}/icons/svg-1.svg`} alt="list" />
            </button>
            <div className="export-divider" />
            <button className="export-btn">
              <img src={`${BASE}/icons/svg-2.svg`} alt="grid" />
            </button>
          </div>
        </div>
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th className="sortable col-client" onClick={() => handleSort('client')}>
                  <div className="th-content">
                    Client
                    <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" />
                  </div>
                </th>
                <th className="sortable col-project" onClick={() => handleSort('project')}>
                  <div className="th-content">
                    Project
                    <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" />
                  </div>
                </th>
                <th className="sortable col-step" onClick={() => handleSort('step')}>
                  <div className="th-content">
                    Step
                    <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" />
                  </div>
                </th>
                <th className="sortable col-task" onClick={() => handleSort('task')}>
                  <div className="th-content">
                    Task
                    <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" />
                  </div>
                </th>
                <th className="col-status">Status</th>
                <th className="col-actions"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>No tasks found.</td></tr>
              ) : (
                items.map(item => (
                  <tr key={item.id}>
                    <td className="td-client">{item.client_name}</td>
                    <td className="td-project">{item.project_name}</td>
                    <td className="td-step">{item.step_name}</td>
                    <td className="td-status">
                      <span className={`status-dot ${item.task_status}`} />
                      <span className="status-text">{STATUS_LABELS[item.task_status]}</span>
                    </td>
                    <td className="td-actions">
                      {item.task_status === 'completed' ? (
                        <div className="completed-badge">
                          <span>Completed</span>
                          <img src={`${BASE}/icons/svg-8.svg`} alt="check" />
                        </div>
                      ) : (
                        <button
                          className="mark-complete-btn"
                          onClick={() => handleComplete(item.id)}
                          disabled={completing === item.id}
                        >
                          {completing === item.id ? 'Completing...' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                    <td></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination-row">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startItem}–{endItem} of {pagination.total_items} results
            </span>
            <div className="page-size-select">
              <span className="pagination-text">Results per page</span>
              <div className="page-size-dropdown">
                <button className="page-size-btn" onClick={() => setPageSizeOpen(!pageSizeOpen)}>
                  <span>{pagination.page_size}</span>
                  <img src={`${BASE}/icons/image.svg`} alt="dropdown" />
                </button>
                {pageSizeOpen && (
                  <div className="page-size-menu">
                    {[10, 25, 50].map(size => (
                      <div key={size} className="page-size-option" onClick={() => handlePageSizeChange(size)}>
                        {size}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="pagination-controls">
            <button
              className="page-btn"
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
            >
              <img src={`${BASE}/icons/svg-19.svg`} alt="prev" />
            </button>
            {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 5).map(p => (
              <button
                key={p}
                className={`page-btn ${pagination.page === p ? 'active' : ''}`}
                onClick={() => handlePageChange(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="page-btn"
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.total_pages}
            >
              <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
            </button>
          </div>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </>
  );
};

export default WorklistPage;