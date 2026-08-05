import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_approvals, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalAction, RejectionAction } from '../types';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_TYPE_OPTIONS } from '../types';
const formatDate = (d: string) => { const dt = new Date(d); return `${String(dt.getMonth()+1).padStart(2,'0')}/${String(dt.getDate()).padStart(2,'0')}/${dt.getFullYear()}`; };
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (s: string) => {
  if (s === 'PENDING') return 'status-pill status-pending';
  if (s === 'APPROVED') return 'status-pill status-approved';
  if (s === 'REJECTED') return 'status-pill status-rejected';
  return 'status-pill';
};
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApprovalListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showApprove, setShowApprove] = useState<ApprovalResponse | null>(null);
  const [showReject, setShowReject] = useState<ApprovalResponse | null>(null);
  const [comments, setComments] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadData = useCallback(async (params: ApprovalListParams) => {
    setLoading(true);
    try {
      const res = await list_approvals(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleApprove = async () => {
    if (!showApprove) return;
    setSubmitting(true);
    try {
      const action: ApprovalAction = { comments: comments || null };
      const updated = await approve_request(showApprove.id, action);
      setData(d => d.map(x => x.id === updated.id ? updated : x));
      setShowApprove(null);
      setComments('');
      setToast('Request approved');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleReject = async () => {
    if (!showReject || !reason.trim()) { setToast('Rejection reason is required'); return; }
    setSubmitting(true);
    try {
      const action: RejectionAction = { reason, comments: comments || null };
      const updated = await reject_request(showReject.id, action);
      setData(d => d.map(x => x.id === updated.id ? updated : x));
      setShowReject(null);
      setReason('');
      setComments('');
      setToast('Request rejected');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<ApprovalResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'destination', header: 'Destination' },
    { key: 'estimated_total', header: 'Total', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'approval_type', header: 'Type', render: v => String(v).replace(/_/g, ' ') },
    { key: 'due_at', header: 'Due', render: v => formatDate(String(v)) },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue-badge">OVERDUE</span> : '—' },
    { key: 'status', header: 'Status', render: v => <span className={getStatusClass(String(v))}>{String(v)}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
              <option value="">All</option>
              {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Type</label>
            <select className="filter-select" value={filters.approval_type || ''} onChange={e => setFilters(f => ({ ...f, approval_type: e.target.value as typeof f.approval_type || undefined, page: 1 }))}>
              <option value="">All</option>
              {APPROVAL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>
        <DataTable<ApprovalResponse>
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No pending approvals."
          actions={(row) => (
            <div className="actions">
              <button className="action-btn" title="View Request" onClick={() => navigate(`/requests/${row.travel_request_id}`)}>👁</button>
              {row.status === 'PENDING' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => { setShowApprove(row); setComments(''); }}>Approve</button>
                  <button className="btn btn-danger btn-sm" onClick={() => { setShowReject(row); setReason(''); setComments(''); }}>Reject</button>
                </>
              )}
            </div>
          )}
        />
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showApprove && (
        <div className="modal-overlay" onClick={() => setShowApprove(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Request</h2>
              <button className="modal-close" onClick={() => setShowApprove(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Approve request <strong>{showApprove.request_number}</strong> for <strong>{showApprove.employee_name}</strong>?</p>
              <div className="form-group">
                <label className="form-label">Comments (optional)</label>
                <textarea className="form-textarea" value={comments} onChange={e => setComments(e.target.value)} placeholder="Add any comments..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApprove(null)}>Cancel</button>
              <button className="btn btn-success" disabled={submitting} onClick={handleApprove}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showReject && (
        <div className="modal-overlay" onClick={() => setShowReject(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Request</h2>
              <button className="modal-close" onClick={() => setShowReject(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Reject request <strong>{showReject.request_number}</strong>?</p>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={reason} onChange={e => setReason(e.target.value)} placeholder="Provide rejection reason..." />
              </div>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Comments (optional)</label>
                <textarea className="form-textarea" value={comments} onChange={e => setComments(e.target.value)} placeholder="Additional comments..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReject(null)}>Cancel</button>
              <button className="btn btn-danger" disabled={submitting || !reason.trim()} onClick={handleReject}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}