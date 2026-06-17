import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_approvals, update_approval } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApprovalResponse, ApprovalUpdate, ApprovalListParams, ApprovalStatus, ApprovalLevel, ApprovalDecision } from '../types';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types';

function formatDate(d: string): string {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US');
}

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: ApprovalStatus): string {
  const map: Record<ApprovalStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', escalated: 'pill-orange' };
  return map[status] || 'pill-gray';
}

export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApprovalResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalListParams>(() => ({
    page: 1, page_size: 20,
    status: (searchParams.get('status') as ApprovalStatus) || undefined
  }));
  const [showDecision, setShowDecision] = useState<ApprovalResponse | null>(null);
  const [decisionData, setDecisionData] = useState<ApprovalUpdate>({ decision: 'approved' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const load = async (p: ApprovalListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_approvals(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };

  const handleQuickAction = async (id: string, decision: ApprovalDecision) => {
    if (decision === 'denied') {
      const item = items.find(i => i.id === id);
      if (item) {
        setShowDecision(item);
        setDecisionData({ decision: 'denied', decision_notes: '' });
      }
      return;
    }
    setSaving(true);
    try {
      await update_approval(id, { decision });
      setToast({ msg: `Approval ${decision}`, type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDecisionSubmit = async () => {
    if (!showDecision) return;
    setSaving(true);
    try {
      await update_approval(showDecision.id, decisionData);
      setShowDecision(null);
      setToast({ msg: `Approval ${decisionData.decision}`, type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<ApprovalResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'claim_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'approval_level', header: 'Level' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as ApprovalStatus)}`}>{v as string}</span> },
    { key: 'sla_due_date', header: 'Due Date', render: (v, row) => (
      <span>
        {formatDate(v as string)}
        {row.is_overdue && <span className="overdue-badge"> ⚠ Overdue</span>}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {row.status === 'pending' && (
          <>
            <button className="btn btn-sm btn-success" onClick={() => handleQuickAction(row.id, 'approved')} disabled={saving}>Approve</button>
            <button className="btn btn-sm btn-danger" onClick={() => handleQuickAction(row.id, 'denied')} disabled={saving}>Deny</button>
            <button className="btn btn-sm btn-warning" onClick={() => handleQuickAction(row.id, 'escalated')} disabled={saving}>Escalate</button>
          </>
        )}
      </div>
    )}
  ];

  const pageCount = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by claim number..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApprovalStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.approval_level || ''} onChange={e => setFilters(f => ({ ...f, approval_level: e.target.value as ApprovalLevel || undefined, page: 1 }))}>
            <option value="">All Levels</option>
            {APPROVAL_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/claims/${row.claim_id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {pageCount || 1}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === pageCount || pageCount === 0} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showDecision && (
        <div className="modal-overlay" onClick={() => setShowDecision(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Deny Approval</h2>
              <button className="modal-close" onClick={() => setShowDecision(null)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">Decision Notes</label>
              <textarea className="form-textarea" value={decisionData.decision_notes || ''} onChange={e => setDecisionData(f => ({ ...f, decision_notes: e.target.value }))} placeholder="Reason for denial..." />
            </div>
            <div className="form-group">
              <label className="form-label">Adjusted Amount (optional)</label>
              <input type="number" step="0.01" className="form-input" value={decisionData.adjusted_amount || ''} onChange={e => setDecisionData(f => ({ ...f, adjusted_amount: Number(e.target.value) || undefined }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDecision(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDecisionSubmit} disabled={saving}>{saving ? 'Processing...' : 'Deny'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}