import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_leave_requests, create_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request } from '../api-client';
import type { LeaveRequest, CreateLeaveRequest, UpdateLeaveRequest, LeaveRequestListParams, LeaveType, LeaveRequestStatus } from '../types';
import { LEAVE_REQUEST_STATUS_OPTIONS, LEAVE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveRequestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [createForm, setCreateForm] = useState<CreateLeaveRequest>({
    leave_type: 'ANNUAL',
    start_date: '',
    end_date: '',
    reason: '',
    attachment_url: null,
  });
  const [editForm, setEditForm] = useState<UpdateLeaveRequest | null>(null);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const navigate = useNavigate();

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
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRequest = await create_leave_request(createForm);
      setRequests([newRequest, ...requests]);
      setShowCreateModal(false);
      setCreateForm({
        leave_type: 'ANNUAL',
        start_date: '',
        end_date: '',
        reason: '',
        attachment_url: null,
      });
      setToast('Leave request created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !editForm) return;
    try {
      const updatedRequest = await update_leave_request(selectedRequest.id, editForm);
      setRequests(requests.map(req => req.id === updatedRequest.id ? updatedRequest : req));
      setShowEditModal(false);
      setSelectedRequest(null);
      setEditForm(null);
      setToast('Leave request updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this leave request?')) return;
    try {
      setRunningAction(id);
      await delete_leave_request(id);
      setRequests(requests.filter(req => req.id !== id));
      setToast('Leave request deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setRunningAction(null);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      const updatedRequest = await approve_leave_request(selectedRequest.id, approvalNotes);
      setRequests(requests.map(req => req.id === updatedRequest.id ? updatedRequest : req));
      setShowApproveModal(false);
      setSelectedRequest(null);
      setApprovalNotes('');
      setToast('Leave request approved successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      const updatedRequest = await reject_leave_request(selectedRequest.id, rejectionReason);
      setRequests(requests.map(req => req.id === updatedRequest.id ? updatedRequest : req));
      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectionReason('');
      setToast('Leave request rejected successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      attachment_url: request.attachment_url,
    });
    setShowEditModal(true);
  };

  const openApproveModal = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setShowApproveModal(true);
  };

  const openRejectModal = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setShowRejectModal(true);
  };

  const columns: Column<LeaveRequest>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'employee_name', header: 'Employee' },
    {
      key: 'leave_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill leave-type-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'days_requested', header: 'Days' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase().replace(/_/g, '-')}`}>
          {String(value).replace(/_/g, ' ')}
        </span>
      ),
    },
    { key: 'created_at', header: 'Created' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, request) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => navigate(`/leave-requests/${request.id}`)}
          >
            View Details
          </button>
          {request.status === 'SUBMITTED' && (
            <button
              className="btn btn-sm btn-success"
              onClick={() => openApproveModal(request)}
            >
              Approve
            </button>
          )}
          {request.status !== 'REJECTED' && request.status !== 'HR_APPROVED' && (
            <button
              className="btn btn-sm btn-warning"
              onClick={() => openRejectModal(request)}
            >
              Reject
            </button>
          )}
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(request)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDeleteRequest(request.id)}
            disabled={runningAction === request.id}
          >
            {runningAction === request.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <p className="page-subtitle">Manage employee leave requests</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as LeaveRequestStatus || undefined })}
          >
            <option value="">All</option>
            {LEAVE_REQUEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Leave Type</label>
          <select
            className="form-select"
            value={filters.leave_type || ''}
            onChange={(e) => setFilters({ ...filters, leave_type: e.target.value as LeaveType || undefined })}
          >
            <option value="">All</option>
            {LEAVE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Start Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date_from || ''}
            onChange={(e) => setFilters({ ...filters, start_date_from: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Start Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date_to || ''}
            onChange={(e) => setFilters({ ...filters, start_date_to: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Actions</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              +New Request
            </button>
            <button className="btn btn-secondary" onClick={loadRequests}>
              Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable
        data={requests}
        columns={columns}
        loading={loading}
        emptyMessage="No leave requests found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Leave Request</h3>
            </div>
            <form onSubmit={handleCreateRequest}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Leave Type*</label>
                  <select
                    className="form-select"
                    value={createForm.leave_type}
                    onChange={(e) => setCreateForm({ ...createForm, leave_type: e.target.value as LeaveType })}
                    required
                  >
                    {LEAVE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date*</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date*</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason*</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                    minLength={10}
                    maxLength={500}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Attachment URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.attachment_url || ''}
                    onChange={(e) => setCreateForm({ ...createForm, attachment_url: e.target.value || null })}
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

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Request</h3>
            </div>
            <form onSubmit={handleEditRequest}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                    minLength={10}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Attachment URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={editForm.attachment_url || ''}
                    onChange={(e) => setEditForm({ ...editForm, attachment_url: e.target.value || null })}
                  />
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

      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Leave Request</h3>
            </div>
            <form onSubmit={handleApprove}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Approval Notes*</label>
                  <textarea
                    className="form-textarea"
                    value={approvalNotes}
                    onChange={(e) => setApprovalNotes(e.target.value)}
                    minLength={10}
                    maxLength={1000}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Approve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Leave Request</h3>
            </div>
            <form onSubmit={handleReject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Rejection Reason*</label>
                  <textarea
                    className="form-textarea"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    minLength={10}
                    maxLength={1000}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Reject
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