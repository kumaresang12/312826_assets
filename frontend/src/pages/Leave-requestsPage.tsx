import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_leave_requests, 
  create_leave_request, 
  update_leave_request, 
  delete_leave_request 
} from '../api-client';
import type { 
  LeaveRequest, 
  CreateLeaveRequest, 
  UpdateLeaveRequest, 
  LeaveRequestListParams,
  LeaveType,
  Status
} from '../types';
import { LEAVE_TYPE_OPTIONS, STATUS_OPTIONS } from '../types';

export default function LeaveRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<LeaveRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [filters, setFilters] = useState<LeaveRequestListParams>({});
  const [createForm, setCreateForm] = useState<CreateLeaveRequest>({
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: '',
    attachment_url: ''
  });
  const [editForm, setEditForm] = useState<UpdateLeaveRequest>({});

  useEffect(() => {
    loadRequests();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await get_leave_requests(filters);
      setRequests(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newRequest = await create_leave_request(createForm);
      setRequests(prev => [newRequest, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        leave_type: 'annual',
        start_date: '',
        end_date: '',
        reason: '',
        attachment_url: ''
      });
      setToast('Leave request created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;

    try {
      setSubmitting(true);
      const updatedRequest = await update_leave_request(editingRequest.id, editForm);
      setRequests(prev => prev.map(req => req.id === updatedRequest.id ? updatedRequest : req));
      setShowEditModal(false);
      setEditingRequest(null);
      setEditForm({});
      setToast('Leave request updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this leave request?')) return;

    try {
      setCancellingId(id);
      await delete_leave_request(id);
      setRequests(prev => prev.map(req => 
        req.id === id ? { ...req, status: 'cancelled' as Status } : req
      ));
      setToast('Leave request cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCancellingId(null);
    }
  };

  const handleEdit = (request: LeaveRequest) => {
    setEditingRequest(request);
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason || '',
      attachment_url: request.attachment_url || ''
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    return <span className={`status-badge status-${status}`}>{status}</span>;
  };

  const getLeaveTypeBadge = (type: string) => {
    return <span className={`leave-type-badge leave-type-${type}`}>{type}</span>;
  };

  const columns: Column<LeaveRequest>[] = [
    {
      key: 'leave_type',
      header: 'Type',
      render: (value) => getLeaveTypeBadge(String(value))
    },
    {
      key: 'start_date',
      header: 'Start Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'end_date',
      header: 'End Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'duration_days',
      header: 'Duration',
      render: (value) => `${value} days`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="table-actions">
          {row.status === 'pending' && (
            <button 
              className="btn btn-secondary"
              onClick={() => handleEdit(row)}
            >
              Edit
            </button>
          )}
          {(row.status === 'pending' || row.status === 'approved') && (
            <button 
              className="btn btn-danger"
              onClick={() => handleCancel(row.id)}
              disabled={cancellingId === row.id}
            >
              {cancellingId === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading leave requests...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Leave Requests</h1>
        <p className="page-description">Manage your leave requests and track their status</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Leave Requests</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Request
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value as Status || undefined 
              }))}
            >
              <option value="">All</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Leave Type</label>
            <select 
              className="select"
              value={filters.leave_type || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                leave_type: e.target.value as LeaveType || undefined 
              }))}
            >
              <option value="">All</option>
              {LEAVE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Start Date</label>
            <input 
              type="date"
              className="input"
              value={filters.start_date || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                start_date: e.target.value || undefined 
              }))}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">End Date</label>
            <input 
              type="date"
              className="input"
              value={filters.end_date || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                end_date: e.target.value || undefined 
              }))}
            />
          </div>

          <div className="filter-group" style={{ justifyContent: 'flex-end' }}>
            <button 
              className="btn btn-secondary"
              onClick={() => loadRequests()}
            >
              Refresh
            </button>
          </div>
        </div>

        <DataTable data={requests} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Leave Request</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label required">Leave Type</label>
                <select 
                  className="select"
                  value={createForm.leave_type}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    leave_type: e.target.value as LeaveType 
                  }))}
                  required
                >
                  {LEAVE_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input 
                  type="date"
                  className="input"
                  value={createForm.start_date}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    start_date: e.target.value 
                  }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">End Date</label>
                <input 
                  type="date"
                  className="input"
                  value={createForm.end_date}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    end_date: e.target.value 
                  }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea 
                  className="textarea"
                  value={createForm.reason}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    reason: e.target.value 
                  }))}
                  placeholder="Optional reason for leave"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attachment URL</label>
                <input 
                  type="url"
                  className="input"
                  value={createForm.attachment_url}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    attachment_url: e.target.value 
                  }))}
                  placeholder="Optional attachment URL"
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Request'}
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
              <h3 className="modal-title">Edit Leave Request</h3>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input 
                  type="date"
                  className="input"
                  value={editForm.start_date || ''}
                  onChange={(e) => setEditForm(prev => ({ 
                    ...prev, 
                    start_date: e.target.value 
                  }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date</label>
                <input 
                  type="date"
                  className="input"
                  value={editForm.end_date || ''}
                  onChange={(e) => setEditForm(prev => ({ 
                    ...prev, 
                    end_date: e.target.value 
                  }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea 
                  className="textarea"
                  value={editForm.reason || ''}
                  onChange={(e) => setEditForm(prev => ({ 
                    ...prev, 
                    reason: e.target.value 
                  }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attachment URL</label>
                <input 
                  type="url"
                  className="input"
                  value={editForm.attachment_url || ''}
                  onChange={(e) => setEditForm(prev => ({ 
                    ...prev, 
                    attachment_url: e.target.value 
                  }))}
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Request'}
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