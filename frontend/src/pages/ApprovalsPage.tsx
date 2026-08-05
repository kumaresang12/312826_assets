import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_approvals, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalDecision } from '../types';
import { APPROVAL_STATUS_OPTIONS } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApprovalListParams>({ status: searchParams.get('status') as ApprovalListParams['status'] || undefined });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showDecisionModal, setShowDecisionModal] = useState<{ item: ApprovalResponse; action: 'approve' | 'reject' } | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalDecision>({ comments: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_approvals({ ...filters, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleFilterChange = (key: keyof ApprovalListParams, value: string) => {
    if (key === 'approver_email') {
      if (debounce) clearTimeout(debounce);
      setDebounce(setTimeout(() => {
        setFilters(f => ({ ...f, [key]: value || undefined }));
        setPage(1);
      }, 300));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
      setPage(1);
    }
  };
  const openDecision = (item: ApprovalResponse, action: 'approve' | 'reject') => {
    setShowDecisionModal({ item, action });
    setDecisionForm({ comments: '' });
  };
  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showDecisionModal) return;
    setProcessing(showDecisionModal.item.id);
    try {
      if (showDecisionModal.action === 'approve') {
        await approve_request(showDecisionModal.item.id, decisionForm);
        setToast('Request approved');
      } else {
        await reject_request(showDecisionModal.item.id, decisionForm);
        setToast('Request rejected');
      }
      setShowDecisionModal(null);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const columns: Column<ApprovalResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'request_title', header: 'Title' },
    { key: 'estimated_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'approver_name', header: 'Approver' },
    { key: 'approval_level', header: 'Level' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(String(v))}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>{formatDate(String(v))}{row.is_overdue && <span className="overdue-badge">OVERDUE</span>}</span>
    )},
    { key: 'is_overdue', header: '', render: () => null }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Approver email..." onChange={e => handleFilterChange('approver_email', e.target.value)} />
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns.filter(c => c.key !== 'is_overdue')}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => navigate(`/approvals/${row.id}`)}>👁️</button>
                {row.status === 'pending' && (
                  <>
                    <button className="btn btn-success btn-sm" onClick={() => openDecision(row, 'approve')} disabled={processing === row.id}>Approve</button>
                    <button className="btn btn-danger btn-sm" onClick={() => openDecision(row, 'reject')} disabled={processing === row.id}>Reject</button>
                  </>
                )}
              </>
            )}
          />
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} items</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showDecisionModal.action === 'approve' ? 'Approve' : 'Reject'} Request</h2>
              <button className="modal-close" onClick={() => setShowDecisionModal(null)}>&times;</button>
            </div>
            <form onSubmit={handleDecision}>
              <div className="modal-body">
                <p style={{ marginBottom: '1rem' }}>
                  {showDecisionModal.action === 'approve' ? 'Approve' : 'Reject'} request <strong>{showDecisionModal.item.request_number}</strong>?
                </p>
                <div className="form-group">
                  <label className="form-label">Comments <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={decisionForm.comments} onChange={e => setDecisionForm({ comments: e.target.value })} placeholder="Enter your comments..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDecisionModal(null)}>Cancel</button>
                <button type="submit" className={`btn ${showDecisionModal.action === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={processing === showDecisionModal.item.id}>
                  {processing === showDecisionModal.item.id ? 'Processing...' : showDecisionModal.action === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}