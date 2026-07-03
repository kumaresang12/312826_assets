import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { RequestResponse, RequestListParams, REQUEST_STATUS_OPTIONS, REQUEST_URGENCY_OPTIONS, CreateRequestRequest } from '../types';
import { get_requests, create_request } from '../api-client';

export default function RequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequestListParams>({});
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateRequestRequest>({
    mechanic_id: '',
    vehicle_id: '',
    part_id: '',
    quantity: 1,
    urgency: 'normal'
  });
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadRequests = async (params: RequestListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_requests(params);
      setRequests(response.items);
      setTotal(response.total);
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

  const handleFilterChange = (field: keyof RequestListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await create_request(createForm);
      setShowCreateModal(false);
      setCreateForm({
        mechanic_id: '',
        vehicle_id: '',
        part_id: '',
        quantity: 1,
        urgency: 'normal'
      });
      setToast('Request created successfully');
      loadRequests(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const getStatusPill = (status: string) => {
    return (
      <span className={`status-pill status-${status}`}>
        {status}
      </span>
    );
  };

  const getUrgencyPill = (urgency: string) => {
    return (
      <span className={`status-pill urgency-${urgency}`}>
        {urgency}
      </span>
    );
  };

  const columns: Column<RequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { 
      key: 'vehicle_id', 
      header: 'Vehicle',
      render: (value) => `Vehicle ${String(value).slice(0, 8)}...`
    },
    { 
      key: 'part_id', 
      header: 'Part',
      render: (value) => `Part ${String(value).slice(0, 8)}...`
    },
    { key: 'quantity', header: 'Quantity' },
    { 
      key: 'urgency', 
      header: 'Urgency',
      render: (value) => getUrgencyPill(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Requests</h1>
        <p className="page-subtitle">Manage auto parts requests</p>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="filters-grid" style={{ display: 'flex', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {REQUEST_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Urgency</label>
              <select
                className="form-select"
                value={filters.urgency || ''}
                onChange={(e) => handleFilterChange('urgency', e.target.value)}
              >
                <option value="">All Urgencies</option>
                {REQUEST_URGENCY_OPTIONS.map(urgency => (
                  <option key={urgency} value={urgency} style={{ textTransform: 'capitalize' }}>
                    {urgency}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Request
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          Error loading requests: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Parts Requests ({total} total)</h2>
        </div>
        <DataTable
          data={requests}
          columns={columns}
          loading={loading}
          onRowClick={(request) => navigate(`/requests/${request.id}`)}
          emptyMessage="No requests found. Create your first request to get started."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Request</h2>
              <button className="close-button" onClick={() => setShowCreateModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreateRequest}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Mechanic ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.mechanic_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, mechanic_id: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.vehicle_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, vehicle_id: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Part ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.part_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, part_id: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    required
                    value={createForm.quantity}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Urgency *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.urgency}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, urgency: e.target.value as any }))}
                  >
                    {REQUEST_URGENCY_OPTIONS.map(urgency => (
                      <option key={urgency} value={urgency} style={{ textTransform: 'capitalize' }}>
                        {urgency}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}