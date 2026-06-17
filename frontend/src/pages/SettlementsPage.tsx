import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_settlements, create_settlement, update_settlement, delete_settlement, approve_settlement, process_settlement_payment, list_claims } from '../api-client';
import { SETTLEMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS, DECISION_OPTIONS } from '../types';
import type { SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams, SettlementStatus, PaymentMethod, Decision, ClaimResponse } from '../types';

export default function SettlementsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<SettlementResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SettlementListParams>({ status: searchParams.get('status') as SettlementStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [editing, setEditing] = useState<SettlementResponse | null>(null);
  const [selectedItem, setSelectedItem] = useState<SettlementResponse | null>(null);
  const [form, setForm] = useState<SettlementCreate>({ claim_id: '', settlement_amount: 0, payment_method: 'ach' });
  const [approveForm, setApproveForm] = useState<{ decision: Decision; notes: string }>({ decision: 'approved', notes: '' });
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);

  const load = async (params: SettlementListParams) => {
    setLoading(true);
    try {
      const res = await list_settlements(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClaims = async () => {
    try { const res = await list_claims({ status: 'approved', page_size: 100 }); setClaims(res.items); } catch (e) { /* ignore */ }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { loadClaims(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const getStatusPill = (status: SettlementStatus) => {
    const map: Record<SettlementStatus, string> = { draft: 'pill-gray', pending_approval: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', processing: 'pill-blue', paid: 'pill-teal', failed: 'pill-red' };
    return <span className={`pill ${map[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };

  const getMethodBadge = (method: PaymentMethod) => {
    const map: Record<PaymentMethod, string> = { ach: 'pill-blue', wire: 'pill-purple', check: 'pill-gray' };
    return <span className={`badge ${map[method]}`}>{method.toUpperCase()}</span>;
  };

  const columns: Column<SettlementResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'settlement_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: (v) => getMethodBadge(v as PaymentMethod) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as SettlementStatus) },
    { key: 'payee_name', header: 'Payee', render: (v) => v || '-' },
    { key: 'approved_at', header: 'Approved', render: (v) => formatDate(v as string | null) },
    { key: 'paid_at', header: 'Paid', render: (v) => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {(row.status === 'draft' || row.status === 'pending_approval') && <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); openApproveModal(row); }}>Approve/Reject</button>}
        {row.status === 'approved' && <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); handleProcessPayment(row.id); }} disabled={processing === row.id}>{processing === row.id ? 'Processing...' : 'Process Payment'}</button>}
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )},
  ];

  const openCreate = () => {
    setEditing(null);
    setForm({ claim_id: '', settlement_amount: 0, payment_method: 'ach' });
    setShowModal(true);
  };

  const openEdit = (item: SettlementResponse) => {
    setEditing(item);
    setForm({ claim_id: item.claim_id, settlement_amount: item.settlement_amount, payment_method: item.payment_method, payee_name: item.payee_name || '', payee_account: item.payee_account || '', notes: item.notes || '' });
    setShowModal(true);
  };

  const openApproveModal = (item: SettlementResponse) => {
    setSelectedItem(item);
    setApproveForm({ decision: 'approved', notes: '' });
    setShowApproveModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editing) {
        const upd: SettlementUpdate = { settlement_amount: form.settlement_amount, payment_method: form.payment_method, payee_name: form.payee_name, payee_account: form.payee_account, notes: form.notes };
        await update_settlement(editing.id, upd);
        setToast('Settlement updated');
      } else {
        await create_settlement(form);
        setToast('Settlement created');
      }
      setShowModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await approve_settlement(selectedItem.id, approveForm.decision, approveForm.notes || undefined);
      setToast(`Settlement ${approveForm.decision}`);
      setShowApproveModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessPayment = async (id: string) => {
    if (!window.confirm('Process payment for this settlement?')) return;
    setProcessing(id);
    try {
      await process_settlement_payment(id);
      setToast('Payment processing initiated');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this settlement?')) return;
    try {
      await delete_settlement(id);
      setToast('Settlement deleted');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settlements ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Settlement</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as SettlementStatus || undefined })}>
            <option value="">All Statuses</option>
            {SETTLEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.payment_method || ''} onChange={(e) => setFilters({ ...filters, payment_method: e.target.value as PaymentMethod || undefined })}>
            <option value="">All Methods</option>
            {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editing ? 'Edit Settlement' : 'New Settlement'}</span><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editing && (
                <div className="form-group"><label className="form-label required">Claim</label><select className="form-select" value={form.claim_id} onChange={(e) => setForm({ ...form, claim_id: e.target.value })}><option value="">Select...</option>{claims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.policyholder_name}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label required">Settlement Amount</label><input className="form-input" type="number" step="0.01" value={form.settlement_amount} onChange={(e) => setForm({ ...form, settlement_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label required">Payment Method</label><select className="form-select" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value as PaymentMethod })}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Payee Name</label><input className="form-input" value={form.payee_name || ''} onChange={(e) => setForm({ ...form, payee_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Payee Account</label><input className="form-input" value={form.payee_account || ''} onChange={(e) => setForm({ ...form, payee_account: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Approve/Reject Settlement</span><button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Decision</label><select className="form-select" value={approveForm.decision} onChange={(e) => setApproveForm({ ...approveForm, decision: e.target.value as Decision })}>{DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={approveForm.notes} onChange={(e) => setApproveForm({ ...approveForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleApprove} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}