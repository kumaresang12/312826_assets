import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_approval_tasks, 
  approve_task, 
  reject_task 
} from '../api-client';
import type { 
  ApprovalTask, 
  ApprovalTaskListParams,
  ApprovalStatus,
  LeaveType
} from '../types';
import { APPROVAL_STATUS_OPTIONS, LEAVE_TYPE_OPTIONS } from '../types';

export default function ApprovalTasksPage() {
  const [tasks, setTasks] = useState<ApprovalTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingTask, setRejectingTask] = useState<ApprovalTask | null>(null);
  const [rejectComments, setRejectComments] = useState('');
  const [actioningId, setActioningId] = useState<string | null>(null);

  const [filters, setFilters] = useState<ApprovalTaskListParams>({});

  useEffect(() => {
    loadTasks();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const response = await get_approval_tasks(filters);
      setTasks(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (task: ApprovalTask) => {
    if (!window.confirm('Are you sure you want to approve this leave request?')) return;

    try {
      setActioningId(task.id);
      const updatedTask = await approve_task(task.id);
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
      setToast('Leave request approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActioningId(null);
    }
  };

  const handleRejectClick = (task: ApprovalTask) => {
    setRejectingTask(task);
    setRejectComments('');
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingTask || !rejectComments.trim()) return;

    try {
      setActioningId(rejectingTask.id);
      const updatedTask = await reject_task(rejectingTask.id, rejectComments);
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
      setShowRejectModal(false);
      setRejectingTask(null);
      setRejectComments('');
      setToast('Leave request rejected successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActioningId(null);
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

  const columns: Column<ApprovalTask>[] = [
    {
      key: 'leave_request',
      header: 'Employee',
      render: (value) => (value as any)?.employee_name || 'N/A'
    },
    {
      key: 'leave_request',
      header: 'Type',
      render: (value) => getLeaveTypeBadge((value as any)?.leave_type || '')
    },
    {
      key: 'leave_request',
      header: 'Start Date',
      render: (value) => formatDate((value as any)?.start_date || '')
    },
    {
      key: 'leave_request',
      header: 'Duration',
      render: (value) => `${(value as any)?.duration_days || 0} days`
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
            <>
              <button 
                className="btn btn-success"
                onClick={() => handleApprove(row)}
                disabled={actioningId === row.id}
              >
                {actioningId === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button 
                className="btn btn-danger"
                onClick={() => handleRejectClick(row)}
                disabled={actioningId === row.id}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading approval tasks...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Tasks</h1>
        <p className="page-description">Review and approve leave requests from your team</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pending Approvals</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value as ApprovalStatus || undefined 
              }))}
            >
              <option value="">All</option>
              {APPROVAL_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group" style={{ justifyContent: 'flex-end' }}>
            <button 
              className="btn btn-secondary"
              onClick={() => loadTasks()}
            >
              Refresh
            </button>
          </div>
        </div>

        <DataTable data={tasks} columns={columns} />
      </div>

      {showRejectModal && rejectingTask && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Leave Request</h3>
              <button onClick={() => setShowRejectModal(false)}>×</button>
            </div>

            <form onSubmit={handleRejectSubmit}>
              <div className="form-group">
                <label className="form-label required">Rejection Comments</label>
                <textarea 
                  className="textarea"
                  value={rejectComments}
                  onChange={(e) => setRejectComments(e.target.value)}
                  placeholder="Please provide a reason for rejection"
                  required
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-danger"
                  disabled={!rejectComments.trim() || actioningId === rejectingTask.id}
                >
                  {actioningId === rejectingTask.id ? 'Rejecting...' : 'Reject Request'}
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