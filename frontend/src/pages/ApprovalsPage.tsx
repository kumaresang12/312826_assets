import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_pending_approvals, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalAction } from '../types';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalListParams>({});
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [commentForm, setCommentForm] = useState<ApprovalAction>({ comments: '' });

  const loadApprovals = async (params: ApprovalListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_pending_approvals(params);
      setApprovals(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openCommentModal = (requestId: string, action: 'approve' | 'reject') => {
    setSelectedRequestId(requestId);
    setActionType(action);
    setCommentForm({ comments: '' });
    setShowCommentModal(true);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessing(selectedRequestId);
      if (actionType === 'approve') {
        await approve_request(selectedRequestId, commentForm);
        setToast('Request approved successfully');
      } else {
        await reject_request(selectedRequestId, commentForm);
        setToast('Request rejected successfully');
      }
      setShowCommentModal(false);
      loadApprovals(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const columns: Column<ApprovalResponse>[] = [
    { key: 'request_id', header: 'Request ID' },
    { key: 'level', header: 'Level' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'approved_by', header: 'Approved By' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => row.status === 'pending' ? (
        <div className="action-buttons">
          <button 
            className="btn btn-success" 
            onClick={() => openCommentModal(row.request_id, 'approve')}
            disabled={processing === row.request_id}
          >
            {processing === row.request_id ? 'Processing...' : 'Approve'}
          </button>
          <button 
            className="btn btn-error" 
            onClick={() => openCommentModal(row.request_id, 'reject')}
            disabled={processing === row.request_id}
          >
            {processing === row.request_id ? 'Processing...' : 'Reject'}
          </button>
        </div>
      ) : null
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Level</label>
          <select 
            className="form-select"
            value={filters.level || ''}
            onChange={(e) => setFilters({...filters, level: e.target.value ? Number(e.target.value) : undefined})}
          >
            <option value="">All</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadApprovals(filters)}>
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
        <DataTable data={approvals} columns={columns} />
      )}

      {showCommentModal && (
        <div className="modal-overlay" onClick={() => setShowCommentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {actionType === 'approve' ? 'Approve' : 'Reject'} Request
              </h3>
            </div>
            <form onSubmit={handleCommentSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Comments *</label>
                  <textarea 
                    className="form-input"
                    rows={4}
                    value={commentForm.comments}
                    onChange={(e) => setCommentForm({...commentForm, comments: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCommentModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`btn ${actionType === 'approve' ? 'btn-success' : 'btn-error'}`}
                >
                  {actionType === 'approve' ? 'Approve' : 'Reject'}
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