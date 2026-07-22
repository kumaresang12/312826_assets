import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, X } from 'lucide-react';
import { getLeaves, approveLeave, rejectLeave } from '../api-client';
import { Leave } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';

export default function LeaveListPage() {
  const { showToast } = useNotification();
  const { user } = useAuth();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const canApprove = user?.role === 'admin' || user?.role === 'teacher';
  const canApply = user?.role === 'student' || user?.role === 'parent';

  useEffect(() => {
    loadLeaves();
  }, [statusFilter]);

  const loadLeaves = async () => {
    try {
      const data = await getLeaves({ status: statusFilter || undefined });
      setLeaves(data);
    } catch (error) {
      console.error('Failed to load leaves:', error);
      showToast('error', 'Failed to load leave requests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string, studentName: string) => {
    try {
      await approveLeave(id);
      showToast('success', 'Leave approved', `Leave request for ${studentName} has been approved`);
      loadLeaves();
    } catch (error) {
      showToast('error', 'Failed to approve leave');
    }
  };

  const handleReject = async (id: string, studentName: string) => {
    const remarks = prompt('Enter rejection remarks (optional):');
    try {
      await rejectLeave(id, remarks || undefined);
      showToast('success', 'Leave rejected', `Leave request for ${studentName} has been rejected`);
      loadLeaves();
    } catch (error) {
      showToast('error', 'Failed to reject leave');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return 'badge-warning';
      case 'approved':
        return 'badge-success';
      case 'rejected':
        return 'badge-danger';
      default:
        return 'badge-gray';
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Leave Requests</h1>
            <p className="page-subtitle">
              {canApprove ? 'Review and manage leave applications' : 'View and apply for leave'}
            </p>
          </div>
          {canApply && (
            <Link to="/leaves/apply" className="btn btn-primary">
              <Plus size={18} />
              Apply for Leave
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <label className="form-label" style={{ margin: 0 }}>Status:</label>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : leaves.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No leave requests found</h3>
            <p className="empty-state-description">
              {statusFilter ? 'Try changing the filter' : 'No leave applications yet'}
            </p>
            {canApply && (
              <Link to="/leaves/apply" className="btn btn-primary">
                <Plus size={18} />
                Apply for Leave
              </Link>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Reason</th>
                  <th>Status</th>
                  {canApprove && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave) => (
                  <tr key={leave.id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{leave.student_name}</td>
                    <td style={{ textTransform: 'capitalize' }}>{leave.type}</td>
                    <td>{leave.start_date}</td>
                    <td>{leave.end_date}</td>
                    <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {leave.reason}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(leave.status)}`}>
                        {leave.status}
                      </span>
                    </td>
                    {canApprove && (
                      <td>
                        {leave.status === 'pending' ? (
                          <div className="table-actions">
                            <button
                              className="btn btn-ghost btn-icon"
                              onClick={() => handleApprove(leave.id, leave.student_name)}
                              title="Approve"
                              style={{ color: 'var(--color-success-600)' }}
                            >
                              <Check size={16} />
                            </button>
                            <button
                              className="btn btn-ghost btn-icon"
                              onClick={() => handleReject(leave.id, leave.student_name)}
                              title="Reject"
                              style={{ color: 'var(--color-error-600)' }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                            {leave.reviewed_by ? `by ${leave.reviewed_by}` : '-'}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
