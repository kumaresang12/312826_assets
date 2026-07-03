import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_requests, create_request, update_request, submit_request } from '../api-client';
import type { RequestResponse, RequestListParams, RequestCreate, RequestUpdate, Priority } from '../types';
import { REQUEST_STATUS_OPTIONS, PRIORITY_OPTIONS, CAMERA_TYPE_OPTIONS } from '../types';

export default function RequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<RequestResponse | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<RequestCreate>({
    title: '',
    department: '',
    location_address: '',
    priority: 'medium'
  });
  const [editForm, setEditForm] = useState<RequestUpdate>({});

  const loadRequests = async (params: RequestListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_requests(params);
      setRequests(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRequest = await create_request(createForm);
      setRequests([newRequest, ...requests]);
      setShowCreateModal(false);
      setCreateForm({ title: '', department: '', location_address: '', priority: 'medium' });
      setToast('Request created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    try {
      const updated = await update_request(editingRequest.id, editForm);
      setRequests(requests.map(r => r.id === updated.id ? updated : r));
      setShowEditModal(false);
      setEditingRequest(null);
      setEditForm({});
      setToast('Request updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmitRequest = async (id: string) => {
    if (!window.confirm('Submit this request for approval?')) return;
    try {
      setSubmitting(id);
      const updated = await submit_request(id);
      setRequests(requests.map(r => r.id === updated.id ? updated : r));
      setToast('Request submitted for approval');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const openEditModal = (request: RequestResponse) => {
    setEditingRequest(request);
    setEditForm({
      title: request.title,
      description: request.description,
      location_address: request.location_address,
      location_coordinates: request.location_coordinates,
      camera_count: request.camera_count,
      camera_type: request.camera_type,
      priority: request.priority,
      estimated_cost: request.estimated_cost,
      notes: request.notes
    });
    setShowEditModal(true);
  };

  const columns: Column<RequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'title', header: 'Title' },
    { key: 'department', header: 'Department' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`status-pill priority-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${String(value).replace(' ', '_')}`}>{String(value)}</span>
    },
    {
      key: 'estimated_cost',
      header: 'Est. Cost',
      render: (value) => value ? `$${Number(value).toLocaleString()}` : ''
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-secondary" onClick={() => openEditModal(row)}>Edit</button>
          {row.status === 'draft' && (
            <button 
              className="btn btn-primary" 
              onClick={() => handleSubmitRequest(row.id)}
              disabled={submitting === row.id}
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Installation Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Request
        </button>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
          >
            <option value="">All</option>
            {REQUEST_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <input 
            className="form-input"
            placeholder="Search department..."
            value={filters.department || ''}
            onChange={(e) => setFilters({...filters, department: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Priority</label>
          <select 
            className="form-select"
            multiple
            value={filters.priority || []}
            onChange={(e) => {
              const selected = Array.from(e.target.selectedOptions, option => option.value as Priority);
              setFilters({...filters, priority: selected.length ? selected : undefined});
            }}
          >
            {PRIORITY_OPTIONS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadRequests(filters)}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="card">
          <div className="card-body loading-skeleton" style={{height: '200px'}}></div>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-body">
            <p style={{color: 'var(--error-color)'}}>{error}</p>
          </div>
        </div>
      ) : (
        <DataTable data={requests} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Request</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input 
                      className="form-input"
                      value={createForm.title}
                      onChange={(e) => setCreateForm({...createForm, title: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <input 
                      className="form-input"
                      value={createForm.department}
                      onChange={(e) => setCreateForm({...createForm, department: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location Address *</label>
                    <input 
                      className="form-input"
                      value={createForm.location_address}
                      onChange={(e) => setCreateForm({...createForm, location_address: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority *</label>
                    <select 
                      className="form-select"
                      value={createForm.priority}
                      onChange={(e) => setCreateForm({...createForm, priority: e.target.value as Priority})}
                    >
                      {PRIORITY_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Camera Type</label>
                    <select 
                      className="form-select"
                      value={createForm.camera_type || ''}
                      onChange={(e) => setCreateForm({...createForm, camera_type: e.target.value as any || undefined})}
                    >
                      <option value="">Select type</option>
                      {CAMERA_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Camera Count</label>
                    <input 
                      className="form-input"
                      type="number"
                      min="1"
                      max="50"
                      value={createForm.camera_count || ''}
                      onChange={(e) => setCreateForm({...createForm, camera_count: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Cost</label>
                    <input 
                      className="form-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={createForm.estimated_cost || ''}
                      onChange={(e) => setCreateForm({...createForm, estimated_cost: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-input"
                      rows={3}
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm({...createForm, description: e.target.value || undefined})}
                    />
                  </div>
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

      {showEditModal && editingRequest && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Request</h3>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input 
                      className="form-input"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location Address</label>
                    <input 
                      className="form-input"
                      value={editForm.location_address || ''}
                      onChange={(e) => setEditForm({...editForm, location_address: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select 
                      className="form-select"
                      value={editForm.priority || ''}
                      onChange={(e) => setEditForm({...editForm, priority: e.target.value as Priority})}
                    >
                      {PRIORITY_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Camera Type</label>
                    <select 
                      className="form-select"
                      value={editForm.camera_type || ''}
                      onChange={(e) => setEditForm({...editForm, camera_type: e.target.value as any || undefined})}
                    >
                      <option value="">Select type</option>
                      {CAMERA_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}