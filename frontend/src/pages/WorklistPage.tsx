import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import {
  list_work_items,
  list_categories,
  create_work_item,
  update_work_item,
  delete_work_item,
  update_work_item_status
} from '../api-client';
import type {
  WorkItemResponse,
  WorkItemCreateRequest,
  WorkItemUpdateRequest,
  CategoryResponse,
  WorkItemListParams,
  Status,
  Priority
} from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, SORT_BY_OPTIONS } from '../types';

const WorklistPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<WorkItemResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 });
  const [filters, setFilters] = useState<WorkItemListParams>(() => {
    const status = searchParams.get('status') as Status | null;
    return {
      status: status || undefined,
      sort_by: 'due_date',
      order: 'asc',
      page: 1,
      page_size: 20
    };
  });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkItemResponse | null>(null);
  const [formData, setFormData] = useState<WorkItemCreateRequest>({
    title: '',
    description: null,
    status: 'pending',
    priority: 'medium',
    due_date: null,
    category_id: null,
    assigned_to: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async (params: WorkItemListParams) => {
    setLoading(true);
    try {
      const [itemsRes, catsRes] = await Promise.all([
        list_work_items(params),
        list_categories()
      ]);
      setItems(itemsRes.items);
      setMeta({ page: itemsRes.page, total_pages: itemsRes.total_pages, total: itemsRes.total });
      setCategories(catsRes);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  const setFilter = (key: keyof WorkItemListParams, val: unknown) => {
    setFilters(prev => ({ ...prev, [key]: val, page: 1 }));
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilter('search', value || undefined);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field as WorkItemListParams['sort_by'],
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setFilters({ sort_by: 'due_date', order: 'asc', page: 1, page_size: 20 });
  };

  const handleRowClick = (item: WorkItemResponse) => {
    navigate(`/worklist/${item.id}`);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_work_item(formData);
      showToast('Work item created successfully', 'success');
      setShowCreateModal(false);
      resetForm();
      loadData(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSubmitting(true);
    try {
      const updateData: WorkItemUpdateRequest = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        due_date: formData.due_date,
        category_id: formData.category_id,
        assigned_to: formData.assigned_to
      };
      await update_work_item(editingItem.id, updateData);
      showToast('Work item updated successfully', 'success');
      setShowEditModal(false);
      setEditingItem(null);
      resetForm();
      loadData(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: WorkItemResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(item.id);
      showToast('Work item deleted', 'success');
      loadData(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleStatusChange = async (item: WorkItemResponse, newStatus: Status, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await update_work_item_status(item.id, { status: newStatus, comment: null });
      showToast('Status updated', 'success');
      loadData(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const openEditModal = (item: WorkItemResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItem(item);
    setFormData({
      title: item.title,
      description: item.description,
      status: item.status,
      priority: item.priority,
      due_date: item.due_date,
      category_id: item.category_id,
      assigned_to: item.assigned_to
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: null,
      status: 'pending',
      priority: 'medium',
      due_date: null,
      category_id: null,
      assigned_to: null
    });
  };

  const columns: Column<WorkItemResponse>[] = [
    { key: 'item_number', header: 'ID', sortable: false },
    { key: 'title', header: 'Title', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (val, row) => (
        <select
          className={`status-select badge-${val}`}
          value={val as string}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as Status, e as unknown as React.MouseEvent)}
          style={{
            backgroundColor: `var(--color-status-${val}-bg)`,
            color: `var(--color-status-${val})`
          }}
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: val => <span className={`badge badge-${val}`}>{val as string}</span>
    },
    {
      key: 'category_name',
      header: 'Category',
      sortable: false,
      render: val => val ? String(val) : '-'
    },
    {
      key: 'due_date',
      header: 'Due Date',
      sortable: true,
      render: (val, row) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {val ? new Date(val as string).toLocaleDateString() : '-'}
          {row.is_overdue && (
            <svg className="overdue-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
        </span>
      )
    },
    {
      key: 'assigned_to',
      header: 'Assigned To',
      sortable: false,
      render: val => val ? String(val) : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-ghost btn-icon" onClick={e => { e.stopPropagation(); navigate(`/worklist/${row.id}`); }} title="View">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <button className="btn btn-ghost btn-icon" onClick={e => openEditModal(row, e)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button className="btn btn-ghost btn-icon" onClick={e => handleDelete(row, e)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Work Items</h2>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowCreateModal(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Work Item
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input input-search"
            placeholder="Search by title or description..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilter('status', e.target.value || undefined)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="select"
            value={filters.priority || ''}
            onChange={e => setFilter('priority', e.target.value || undefined)}
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category_id || ''}
            onChange={e => setFilter('category_id', e.target.value || undefined)}
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input
            type="date"
            className="input"
            value={filters.due_date_from || ''}
            onChange={e => setFilter('due_date_from', e.target.value || undefined)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input
            type="date"
            className="input"
            value={filters.due_date_to || ''}
            onChange={e => setFilter('due_date_to', e.target.value || undefined)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            className="select"
            value={filters.sort_by || 'due_date'}
            onChange={e => setFilter('sort_by', e.target.value)}
          >
            {SORT_BY_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={handleClearFilters}>Clear Filters</button>
        </div>
      </div>
      <DataTable<WorkItemResponse>
        data={items}
        columns={columns}
        loading={loading}
        onRowClick={handleRowClick}
        sortBy={filters.sort_by}
        order={filters.order}
        onSort={handleSort}
        emptyMessage="No work items found."
      />
      {!loading && items.length > 0 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {items.length} of {meta.total} items
          </div>
          <div className="pagination-controls">
            <button
              className="btn btn-secondary"
              disabled={meta.page === 1}
              onClick={() => setFilters(prev => ({ ...prev, page: prev.page! - 1 }))}
            >
              Previous
            </button>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
              Page {meta.page} of {meta.total_pages}
            </span>
            <button
              className="btn btn-secondary"
              disabled={meta.page >= meta.total_pages}
              onClick={() => setFilters(prev => ({ ...prev, page: prev.page! + 1 }))}
            >
              Next
            </button>
          </div>
        </div>
      )}
      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{showEditModal ? 'Edit Work Item' : 'Create Work Item'}</h3>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={showEditModal ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.title}
                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select
                    className="form-select"
                    required
                    value={formData.priority}
                    onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as Status }))}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.due_date || ''}
                    onChange={e => setFormData(prev => ({ ...prev, due_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category_id || ''}
                    onChange={e => setFormData(prev => ({ ...prev, category_id: e.target.value || null }))}
                  >
                    <option value="">No Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.assigned_to || ''}
                    onChange={e => setFormData(prev => ({ ...prev, assigned_to: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (showEditModal ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
    </div>
  );
};

export default WorklistPage;