import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_leave_balances, get_leave_requests, create_leave_request } from '../api-client';
import type { LeaveBalance, LeaveRequest, CreateLeaveRequest, LeaveType } from '../types';
import { LEAVE_TYPE_OPTIONS } from '../types';

export default function LeaveBalancesPage() {
  const navigate = useNavigate();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [recentRequests, setRecentRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState<CreateLeaveRequest>({
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: '',
    attachment_url: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [balanceData, requestsData] = await Promise.all([
        get_leave_balances(),
        get_leave_requests({ page_size: 5 })
      ]);
      setBalances(balanceData);
      setRecentRequests(requestsData.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleBalanceClick = (leaveType: string) => {
    navigate(`/requests?leave_type=${leaveType}`);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await create_leave_request(createForm);
      setShowCreateModal(false);
      setCreateForm({
        leave_type: 'annual',
        start_date: '',
        end_date: '',
        reason: '',
        attachment_url: ''
      });
      setToast('Leave request created successfully');
      navigate('/requests');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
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

  const getProgressPercentage = (balance: LeaveBalance) => {
    const total = balance.balance_available + balance.balance_used;
    return total > 0 ? (balance.balance_used / total) * 100 : 0;
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of your leave balances and recent requests</p>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <h2>Leave Balances</h2>
        </div>
        <div className="toolbar-right">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Request
          </button>
        </div>
      </div>

      <div className="stats-grid">
        {balances.map((balance) => (
          <div 
            key={balance.leave_type}
            className="stat-card"
            onClick={() => handleBalanceClick(balance.leave_type)}
          >
            <div className="stat-label">{balance.leave_type} Leave</div>
            <div className="stat-value">{balance.balance_available}</div>
            <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '12px' }}>
              Available days • Used: {balance.balance_used} • Pending: {balance.balance_pending}
            </div>
            <div className="stat-progress">
              <div 
                className="stat-progress-bar"
                style={{ width: `${getProgressPercentage(balance)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Requests</h2>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/requests')}
          >
            View All
          </button>
        </div>

        {recentRequests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No recent requests</div>
            <p>You haven't submitted any leave requests recently.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((request) => (
                <tr 
                  key={request.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/requests`)}
                >
                  <td>{getLeaveTypeBadge(request.leave_type)}</td>
                  <td>{formatDate(request.start_date)}</td>
                  <td>{formatDate(request.end_date)}</td>
                  <td>{request.duration_days} days</td>
                  <td>{getStatusBadge(request.status)}</td>
                  <td>{formatDate(request.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}