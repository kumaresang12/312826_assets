import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_employee_leave_balance, get_leave_requests, create_leave_request } from '../api-client';
import type { LeaveBalance, LeaveRequest, CreateLeaveRequest, LeaveType } from '../types';
import { LEAVE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const CURRENT_USER_ID = 'demo-user-id';

export default function DashboardPage() {
  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [recentRequests, setRecentRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateLeaveRequest>({
    leave_type: 'ANNUAL',
    start_date: '',
    end_date: '',
    reason: '',
    attachment_url: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [balanceData, requestsData] = await Promise.all([
        get_employee_leave_balance(CURRENT_USER_ID),
        get_leave_requests({ employee_id: CURRENT_USER_ID, page_size: 5 }),
      ]);
      setBalance(balanceData);
      setRecentRequests(requestsData.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_leave_request(createForm);
      setToast('Leave request created successfully');
      setShowCreateModal(false);
      setCreateForm({
        leave_type: 'ANNUAL',
        start_date: '',
        end_date: '',
        reason: '',
        attachment_url: null,
      });
      navigate('/leave-requests');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleBalanceClick = () => {
    navigate(`/leave-balances?employee_id=${CURRENT_USER_ID}`);
  };

  const handleRequestRowClick = (request: LeaveRequest) => {
    navigate(`/leave-requests/${request.id}`);
  };

  const columns: Column<LeaveRequest>[] = [
    { key: 'request_number', header: 'Request #' },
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
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your leave overview.</p>
      </div>

      {balance && (
        <div className="stats-grid">
          <div className="stat-card" onClick={handleBalanceClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{balance.annual_available}</div>
            <div className="stat-label">Annual Leave Available</div>
          </div>
          <div className="stat-card" onClick={handleBalanceClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{balance.sick_available}</div>
            <div className="stat-label">Sick Leave Available</div>
          </div>
          <div className="stat-card" onClick={handleBalanceClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{balance.annual_provisional_hold}</div>
            <div className="stat-label">Annual Provisional Hold</div>
          </div>
          <div className="stat-card" onClick={handleBalanceClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{balance.sick_provisional_hold}</div>
            <div className="stat-label">Sick Provisional Hold</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Leave Requests</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            New Leave Request
          </button>
        </div>
        <DataTable
          data={recentRequests.map(req => ({ ...req, onClick: () => handleRequestRowClick(req) }))}
          columns={columns}
          emptyMessage="No leave requests found"
        />
      </div>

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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}