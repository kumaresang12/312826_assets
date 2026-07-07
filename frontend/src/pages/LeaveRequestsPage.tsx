import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_leave_requests, create_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request, get_employees } from '../api-client'
import type { LeaveRequestResponse, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListParams, EmployeeResponse } from '../types'
import { LEAVE_REQUEST_STATUS_OPTIONS, LEAVE_TYPE_OPTIONS } from '../types'

export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestResponse | null>(null);
  const [actionComments, setActionComments] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState({ filters: true });
  const navigate = useNavigate();

  const [filters, setFilters] = useState<LeaveRequestListParams>({
    status: searchParams.get('status') ? [searchParams.get('status') as any] : undefined,
    leave_type: undefined,
    employee_id: undefined,
    start_date: undefined,
    end_date: undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });

  const [createForm, setCreateForm] = useState<LeaveRequestCreate>({
    start_date: '',
    end_date: '',
    leave_type: 'ANNUAL',
    reason: ''
  });

  const [editForm, setEditForm] = useState<LeaveRequestUpdate | null>(null);

  useEffect(() => {
    loadData();
    loadEmployees();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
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

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ page_size: 100 });
      setEmployees(response.items);
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  };

  const handleFilterChange = (key: keyof LeaveRequestListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleArrayFilterChange = (key: 'status' | 'leave_type', value: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev[key] as string[] || [];
      const updated = checked 
        ? [...current, value]
        : current.filter(v => v !== value);
      return { ...prev, [key]: updated.length > 0 ? updated : undefined, page: 1 };
    });
  };

  const resetFilters = () => {
    setFilters({
      sort_by: 'created_at',
      order: 'desc',
      page: 1,
      page_size: 20
    });
    setSearchParams({});
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessing('create');
      await create_leave_request(createForm);
      setToast('Leave request created successfully');
      setShowCreateModal(false);
      setCreateForm({
        start_date: '',
        end_date: '',
        leave_type: 'ANNUAL',
        reason: ''
      });
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleEdit = (request: LeaveRequestResponse) => {
    setSelectedRequest(request);
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      leave_type: request.leave_type,
      reason: request.reason
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !editForm) return;
    
    try {
      setProcessing('edit');
      await update_leave_request(selectedRequest.id, editForm);
      setToast('Leave request updated successfully');
      setShowEditModal(false);
      setSelectedRequest(null);
      setEditForm(null);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (request: LeaveRequestResponse) => {
    if (!window.confirm(`Delete leave request ${request.request_number}?`)) return;
    
    try {
      setProcessing(request.id);
      await delete_leave_request(request.id);
      setToast('Leave request deleted successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleAction = (request: LeaveRequestResponse, action: 'approve' | 'reject') => {
    setSelectedRequest(request);
    setActionType(action);
    setActionComments('');
    setShowActionModal(true);
  };

  const submitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    try {
      setProcessing('action');
      if (actionType === 'approve') {
        await approve_leave_request(selectedRequest.id, actionComments);
        setToast('Leave request approved successfully');
      } else {
        await reject_leave_request(selectedRequest.id, actionComments);
        setToast('Leave request rejected successfully');
      }
      setShowActionModal(false);
      setSelectedRequest(null);
      setActionComments('');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const className = `status-badge status-${status.toLowerCase()}`;
    return <span className={className}>{status}</span>;
  };

  const getLeaveTypeBadge = (type: string) => {
    const className = `leave-type-badge leave-type-${type.toLowerCase()}`;
    return <span className={className}>{type}</span>;
  };

  const columns: Column<LeaveRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'leave_type', header: 'Type', render: (value) => getLeaveTypeBadge(String(value)) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'business_days', header: 'Days' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/leave-requests/${row.id}`)}
          >
            View
          </button>
          {row.status === 'DRAFT' && (
            <>
              <button 
                className="btn btn-sm btn-secondary"
                onClick={() => handleEdit(row)}
                disabled={processing === row.id}
              >
                Edit
              </button>
              <button 
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(row)}
                disabled={processing === row.id}
              >
                {processing === row.id ? 'Deleting...' : 'Delete'}
              </button>
            </>
          )}
          {row.status === 'SUBMITTED' && (
            <>
              <button 
                className="btn btn-sm btn-success"
                onClick={() => handleAction(row, 'approve')}
                disabled={processing === 'action'}
              >
                Approve
              </button>
              <button 
                className="btn btn-sm btn-danger"
                onClick={() => handleAction(row, 'reject')}
                disabled={processing === 'action'}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          New Request
        </button>
      </div>

      <div className="filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3>Filters</h3>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="checkbox-group">
                  {LEAVE_REQUEST_STATUS_OPTIONS.map(status => (
                    <div key={status} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={(filters.status || []).includes(status)}
                        onChange={(e) => handleArrayFilterChange('status', status, e.target.checked)}
                      />
                      <label>{status}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Leave Type</label>
                <div className="checkbox-group">
                  {LEAVE_TYPE_OPTIONS.map(type => (
                    <div key={type} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={(filters.leave_type || []).includes(type)}
                        onChange={(e) => handleArrayFilterChange('leave_type', type, e.target.checked)}
                      />
                      <label>{type}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Employee</label>
                <select
                  className="form-select"
                  value={filters.employee_id || ''}
                  onChange={(e) => handleFilterChange('employee_id', e.target.value || undefined)}
                >
                  <option value="">All Employees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={filters.start_date || ''}
                  onChange={(e) => handleFilterChange('start_date', e.target.value || undefined)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={filters.end_date || ''}
                  onChange={(e) => handleFilterChange('end_date', e.target.value || undefined)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Sort By</label>
                <select
                  className="form-select"
                  value={filters.sort_by || 'created_at'}
                  onChange={(e) => handleFilterChange('sort_by', e.target.value)}
                >
                  <option value="created_at">Created Date</option>
                  <option value="start_date">Start Date</option>
                  <option value="request_number">Request Number</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={resetFilters}>
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '1rem', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={requests}
        columns={columns}
        loading={loading}
        emptyMessage="No leave requests found."
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Leave Request</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Leave Type *</label>
                  <select
                    className="form-select"
                    value={createForm.leave_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, leave_type: e.target.value as any }))}
                    required
                  >
                    {LEAVE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
                    required
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing === 'create'}>
                  {processing === 'create' ? 'Creating...' : 'Create Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Leave Request</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, start_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, end_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Leave Type</label>
                  <select
                    className="form-select"
                    value={editForm.leave_type || 'ANNUAL'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, leave_type: e.target.value as any } : null)}
                  >
                    {LEAVE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, reason: e.target.value } : null)}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing === 'edit'}>
                  {processing === 'edit' ? 'Updating...' : 'Update Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showActionModal && selectedRequest && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {actionType === 'approve' ? 'Approve' : 'Reject'} Leave Request
              </h2>
              <button className="modal-close" onClick={() => setShowActionModal(false)}>×</button>
            </div>
            <form onSubmit={submitAction}>
              <div className="modal-body">
                <p>Request: {selectedRequest.request_number}</p>
                <p>Employee: {selectedRequest.employee_name}</p>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">
                    Comments {actionType === 'reject' ? '*' : ''}
                  </label>
                  <textarea
                    className="form-textarea"
                    value={actionComments}
                    onChange={(e) => setActionComments(e.target.value)}
                    required={actionType === 'reject'}
                    maxLength={500}
                    placeholder={`Add ${actionType} comments...`}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowActionModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`btn ${actionType === 'approve' ? 'btn-success' : 'btn-danger'}`}
                  disabled={processing === 'action'}
                >
                  {processing === 'action' ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}