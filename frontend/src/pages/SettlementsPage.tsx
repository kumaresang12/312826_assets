import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_settlements, create_settlement, update_settlement, delete_settlement, approve_settlement, process_settlement_payment, list_claims } from '../api-client';
import type { SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams, ClaimResponse } from '../types';
import { SETTLEMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  pending: 'pill-gray', in_progress: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', paid: 'pill-teal', closed: 'pill-gray'
};
const methodColors: Record<string, string> = { ach: 'pill-blue', wire: 'pill-green', check: 'pill-orange' };
export default function SettlementsPage() {
  const [searchParams] = useSearchParams();
  const [settlements, setSettlements] = useState<SettlementResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SettlementListParams>({
    status: (searchParams.get('status') as SettlementListParams['status']) || undefined,
    page: 1, page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<SettlementResponse | null>(null);
  const [form, setForm] = useState<SettlementCreate>({ claim_id: '', settlement_amount: 0, payment_method: 'ach' });
  const [editForm, setEditForm] = useState<SettlementUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const loadData = async (params: SettlementListParams) => {
    setLoading(true);
    try {
      const [settleRes, claimsRes] = await Promise.all([
        list_settlements(params),
        list_claims({ page_size: 100 })
      ]);
      setSettlements(settleRes.items);
      setTotal(settleRes.total);
      setTotalPages(settleRes.total_pages);
      setClaims(claimsRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_settlement(form);
      setShowCreate(false);
      setForm({ claim_id: '', settlement_amount: 0, payment_method: 'ach' });
      setToast('Settlement created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_settlement(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Settlement updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this settlement?')) return;
    try {
      await delete_settlement(id);
      setToast('Settlement deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleApprove = async (id: string) => {
    setProcessing(id);
    try {
      await approve_settlement(id);
      setToast('Settlement approved');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const handleProcessPayment = async (id: string) => {
    if (!window.confirm('Process payment for this settlement?')) return;
    setProcessing(id);
    try {
      await process_settlement_payment(id);
      setToast('Payment processed');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
  const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const columns: Column<SettlementResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'settlement_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: v => <span className={`pill ${methodColors[v as string]}`}>{(v as string).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'payment_reference', header: 'Reference', render: v => (v as string) || '-' },
    { key: 'paid_at', header: 'Paid At', render: v => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settlements ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Settlement</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as SettlementListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {SETTLEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.payment_method || ''} onChange={e => setFilters(f => ({ ...f, payment_method: e.target.value as SettlementListParams['payment_method'] || undefined, page: 1 }))}>
            <option value="">All Methods</option>
            {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={settlements} columns={columns} actions={row => (
              <>
                <button className="icon-btn" onClick={() => { setShowEdit(row); setEditForm({ settlement_amount: row.settlement_amount, payment_method: row.payment_method, payee_name: row.payee_name || '', settlement_notes: row.settlement_notes || '' }); }}>✏️</button>
                {row.status === 'pending_approval' && (
                  <button className="btn btn-sm btn-success" disabled={processing === row.id} onClick={() => handleApprove(row.id)}>
                    {processing === row.id ? '...' : 'Approve'}
                  </button>
                )}
                {row.status === 'approved' && (
                  <button className="btn btn-sm btn-primary" disabled={processing === row.id} onClick={() => handleProcessPayment(row.id)}>
                    {processing === row.id ? '...' : 'Process'}
                  </button>
                )}
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Settlement</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>
                <option value="">Select...</option>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Settlement Amount</label>
              <input type="number" step="0.01" className="form-input" value={form.settlement_amount} onChange={e => setForm(f => ({ ...f, settlement_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label required">Payment Method</label>
              <select className="form-select" value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as typeof form.payment_method }))}>
                {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Payee Name</label>
              <input className="form-input" value={form.payee_name || ''} onChange={e => setForm(f => ({ ...f, payee_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.settlement_notes || ''} onChange={e => setForm(f => ({ ...f, settlement_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.claim_id} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Settlement</h2><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="form-group"><label className="form-label">Settlement Amount</label>
              <input type="number" step="0.01" className="form-input" value={editForm.settlement_amount || ''} onChange={e => setEditForm(f => ({ ...f, settlement_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label">Payment Method</label>
              <select className="form-select" value={editForm.payment_method || ''} onChange={e => setEditForm(f => ({ ...f, payment_method: e.target.value as typeof editForm.payment_method }))}>
                {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Payee Name</label>
              <input className="form-input" value={editForm.payee_name || ''} onChange={e => setEditForm(f => ({ ...f, payee_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editForm.settlement_notes || ''} onChange={e => setEditForm(f => ({ ...f, settlement_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}