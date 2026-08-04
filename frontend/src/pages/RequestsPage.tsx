import { useEffect, useState } from 'react';
import { get_requests, get_categories, get_users, update_request, delete_request, bulk_update_requests, create_request } from '../api-client';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, ROLE_OPTIONS } from '../types';
import type { RequestResponse, CategoryResponse, UserResponse, RequestListParams, CreateRequestRequest, UpdateRequestRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RequestsPage() {
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequestListParams>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingRequest, setEditingRequest] = useState<RequestResponse | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateRequestRequest>({ title: '', description: '', category_id: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<UpdateRequestRequest | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadCategories();
    loadUsers();
  }, []);

  const loadData = async () => {
    try {
      const data = await get_requests(filters);
      setRequests(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await get_users({ role: 'agent' });
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const handleFilterChange = (key: keyof RequestListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleStatusFilter = (status: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev.status || [];
      if (checked) {
        return { ...prev, status: [...current, status] };
      } else {
        return { ...prev, status: current.filter(s => s !== status) };
      }
    });
  };

  const handlePriorityFilter = (priority: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev.priority || [];
      if (checked) {
        return { ...prev, priority: [...current, priority] };
      } else {
        return { ...prev, priority: current.filter(p => p !== priority) };
      }
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_request(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', description: '', category_id: '', priority: 'medium' });
      setToast('Request created successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest || !editForm) return;
    try {
      await update_request(editingRequest.id, editForm);
      setEditingRequest(null);
      setEditForm(null);
      setToast('Request updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this request?')) return;
    try {
      await delete_request(id);
      setToast('Request deleted successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const status = formData.get('status') as string;
    const assigned_to = formData.get('assigned_to') as string || null;
    
    try {
      await bulk_update_requests({ request_ids: selectedIds, status, assigned_to });
      setShowBulkModal(false);
      setSelectedIds([]);
      setToast('Requests updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const columns: Column<RequestResponse>[] = [
    {
      key: 'request_number',
      header: 'Request #',
    },
    {
      key: 'title',
      header: 'Title',
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (value as any)?.name || ''
    },
    {
      key: 'requester',
      header: 'Requester',
      render: (value) => (value as any)?.full_name || ''
    },
    {
      key: 'assigned_to',
      header: 'Assigned To',
      render: (value) => (value as any)?.full_name || 'Unassigned'
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : ''
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <input
            type="checkbox"
            checked={selectedIds.includes(String(value))}
            onChange={() => toggleSelection(String(value))}
          />
          <button 
            className="icon-btn edit"
            onClick={() => {
              setEditingRequest(row);
              setEditForm({
                title: row.title,
                description: row.description,
                status: row.status,
                priority: row.priority,
                assigned_to: row.assigned_to?.id || null,
                due_date: row.due_date
              });
            }}
          >
            ✏️
          </button>
          <button 
            className="icon-btn delete"
            onClick={() => handleDelete(String(value))}
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading requests...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Service Requests</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Request
          </button>
          {selectedIds.length > 0 && (
            <button 
              className="btn btn-secondary"
              onClick={() => setShowBulkModal(true)}
            >
              Bulk Update ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      <div className="filters">
        <h3 className="filters-title">Filters</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.status?.includes(status) || false}
                    onChange={(e) => handleStatusFilter(status, e.target.checked)}
                  />
                  <span>{status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Priority</label>
            <div className="checkbox-group">
              {PRIORITY_OPTIONS.map(priority => (
                <div key={priority} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.priority?.includes(priority) || false}
                    onChange={(e) => handlePriorityFilter(priority, e.target.checked)}
                  />
                  <span>{priority}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category_id || ''}
              onChange={(e) => handleFilterChange('category_id', e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Assigned To</label>
            <select
              className="form-select"
              value={filters.assigned_to || ''}
              onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
            >
              <option value="">All Agents</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>{user.full_name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search requests..."
            />
          </div>
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}
      {toast && <div className="toast">{toast}</div>}

      <DataTable data={requests} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Request</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={createForm.category_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, category_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingRequest && editForm && (
        <div className="modal-overlay" onClick={() => setEditingRequest(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Request</h3>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, status: e.target.value as any }))}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, priority: e.target.value as any }))}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select
                    className="form-select"
                    value={editForm.assigned_to || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, assigned_to: e.target.value || null }))}
                  >
                    <option value="">Unassigned</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.full_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, due_date: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingRequest(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Update Requests</h3>
            </div>
            <form onSubmit={handleBulkUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select name="status" className="form-select" required>
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assign To</label>
                  <select name="assigned_to" className="form-select">
                    <option value="">No Change</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.full_name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update {selectedIds.length} Requests
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}