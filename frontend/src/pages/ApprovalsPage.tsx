import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_approvals, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalStatus, Priority } from '../types';
import { APPROVAL_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null);
  const [comments, setComments] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<ApprovalListParams>({
    status: searchParams.get('status') as ApprovalStatus || undefined,
    approver_email: searchParams.get('approver_email') || undefined,
    priority: searchParams.getAll('priority') as Priority[] || undefined,
    page: 1,
    page_size: 20
  });

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const data = await get_approvals(filters);
      setApprovals(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateFilters = (newFilters: Partial<ApprovalListParams>) => {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, String(v)));
        } else {
          params.set(key, String(value));
        }
      }
    });
    setSearchParams(params);
  };

  const handleApprove = async (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setComments('');
    setShowApprovalModal(true);
  };

  const handleReject = async (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setComments('');
    setShowRejectionModal(true);
  };

  const submitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval) return;

    setProcessing(selectedApproval.id);
    try {
      const updated = await approve_request(selectedApproval.id, { comments });
      setApprovals(approvals.map(a => a.id === updated.id ? updated : a));
      setShowApprovalModal(false);
      setSelectedApproval(null);
      setComments('');
      setToast('Request approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const submitRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval || !comments.trim()) return;

    setProcessing(selectedApproval.id);
    try {
      const updated = await reject_request(selectedApproval.id, { comments });
      setApprovals(approvals.map(a => a.id === updated.id ? updated : a));
      setShowRejectionModal(false);
      setSelectedApproval(null);
      setComments('');
      setToast('Request rejected successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString('en-US');

  const columns: Column<ApprovalResponse>[] = [
    { 
      key: 'travel_request', 
      header: 'Request #',
      render: (_, row) => row.travel_request.request_number
    },
    { 
      key: 'travel_request', 
      header: 'Traveler',
      render: (_, row) => row.travel_request.traveler_name
    },
    { 
      key: 'travel_request', 
      header: 'Destination',
      render: (_, row) => row.travel_request.destination
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => formatDateTime(value as string)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            onClick={() => navigate(`/approvals/${row.id}`)}
            className="btn btn-sm btn-secondary"
          >
            Details
          </button>
          {row.status === 'pending' && (
            <>
              <button 
                onClick={() => handleApprove(row)}
                disabled={processing === row.id}
                className="btn btn-sm btn-success"
              >
                {processing === row.id ? 'Processing...' : 'Approve'}
              </button>
              <button 
                onClick={() => handleReject(row)}
                disabled={processing === row.id}
                className="btn btn-sm btn-danger"
              >
                {processing === row.id ? 'Processing...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  const handlePriorityChange = (priority: Priority, checked: boolean) => {
    const currentPriorities = filters.priority || [];
    let newPriorities: Priority[];
    
    if (checked) {
      newPriorities = [...currentPriorities, priority];
    } else {
      newPriorities = currentPriorities.filter(p => p !== priority);
    }
    
    updateFilters({ priority: newPriorities.length > 0 ? newPriorities : undefined });
  };

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Approvals</h3>
        <div className="filters">
          <button onClick={loadApprovals} className="btn btn-secondary">
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilters({ status: e.target.value as ApprovalStatus || undefined })}
              className="form-select"
            >
              <option value="">All</option>
              {APPROVAL_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Approver Email</label>
            <input
              type="email"
              value={filters.approver_email || ''}
              onChange={(e) => updateFilters({ approver_email: e.target.value || undefined })}
              className="form-input"
              placeholder="Enter email..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Priority</label>
            <div>
              {PRIORITY_OPTIONS.map(priority => (
                <label key={priority} style={{ display: 'block', margin: '0.25rem 0' }}>
                  <input
                    type="checkbox"
                    checked={(filters.priority || []).includes(priority)}
                    onChange={(e) => handlePriorityChange(priority, e.target.checked)}
                    style={{ marginRight: '0.5rem' }}
                  />
                  {priority}
                </label>
              ))}
            </div>
          </div>
        </div>

        {error && <div className="error">Error: {error}</div>}

        <DataTable
          data={approvals}
          columns={columns}
          loading={loading}
          emptyMessage="No approvals found."
        />
      </div>

      {showApprovalModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Request</h3>
            </div>
            
            <form onSubmit={submitApproval}>
              <p>Are you sure you want to approve the travel request for <strong>{selectedApproval.travel_request.traveler_name}</strong>?</p>
              
              <div className="form-group">
                <label className="form-label">Comments (optional)</label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="form-textarea"
                  rows={4}
                  placeholder="Add any comments about this approval..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowApprovalModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={processing === selectedApproval.id} className="btn btn-success">
                  {processing === selectedApproval.id ? 'Processing...' : 'Approve Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectionModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowRejectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Request</h3>
            </div>
            
            <form onSubmit={submitRejection}>
              <p>Are you sure you want to reject the travel request for <strong>{selectedApproval.travel_request.traveler_name}</strong>?</p>
              
              <div className="form-group">
                <label className="form-label">Rejection Comments *</label>
                <textarea
                  required
                  minLength={10}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="form-textarea"
                  rows={4}
                  placeholder="Please provide a reason for rejecting this request..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowRejectionModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={processing === selectedApproval.id || !comments.trim()} className="btn btn-danger">
                  {processing === selectedApproval.id ? 'Processing...' : 'Reject Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ApprovalsPage;