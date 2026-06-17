import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_settlements, create_settlement, update_settlement, delete_settlement, approve_settlement, process_settlement_payment, list_claims } from '../api-client';
import type { SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams, ClaimResponse, SettlementStatus, PaymentMethod } from '../types';
import { SETTLEMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

export default function SettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SettlementListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<SettlementResponse | null>(null);
  const [form, setForm] = useState<SettlementCreate>({ claim_id: '', settlement_amount: 0, payee_name: '' });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ach');
  const [paymentRef, setPaymentRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: SettlementListParams) => {
    setLoading(true);
    try {
      const [data, claimsData] = await Promise.all([list_settlements(params), list_claims({ status: 'approved', page_size: 100 })]);
      setSettlements(data.items);
      setTotalPages(data.total_pages);
      setClaims(claimsData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatCurrency = (amt: number) => `$${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');

  const columns: Column<SettlementResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'settlement_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'payee_name', header: 'Payee' },
    { key: 'payment_method', header: 'Method', render: v => v ? String(v).toUpperCase() : '-' },
    { key: 'payment_date', header: 'Paid', render: v => v ? formatDate(String(v)) : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const openCreate = () => {
    setEditItem(null);
    setForm({ claim_id: claims[0]?.id || '', settlement_amount: 0, payee_name: '' });
    setShowModal(true);
  };

  const openEdit = (item: SettlementResponse) => {
    setEditItem(item);
    setForm({ claim_id: item.claim_id, settlement_amount: item.settlement_amount, payee_name: item.payee_name, payment_method: item.payment_method || undefined, notes: item.notes || undefined });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: SettlementUpdate = { settlement_amount: form.settlement_amount, payee_name: form.payee_name, payment_method: form.payment_method, notes: form.notes };
        const updated = await update_settlement(editItem.id, updateData);
        setSettlements(prev => prev.map(s => s.id === editItem.id ? updated : s));
        setToast('Settlement updated');
      } else {
        const created = await create_settlement(form);
        setSettlements(prev => [created, ...prev]);
        setToast('Settlement created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: SettlementResponse) => {
    if (item.status !== 'pending') { setToast('Only pending settlements can be deleted'); return; }
    if (!window.confirm('Delete this settlement?')) return;
    try {
      await delete_settlement(item.id);
      setSettlements(prev => prev.filter(s => s.id !== item.id));
      setToast('Settlement deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleApprove = async (item: SettlementResponse) => {
    setSubmitting(true);
    try {
      const updated = await approve_settlement(item.id);
      setSettlements(prev => prev.map(s => s.id === item.id ? updated : s));
      setToast('Settlement approved');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openPayment = (id: string) => {
    setPaymentId(id);
    setPaymentMethod('ach');
    setPaymentRef('');
    setShowPaymentModal(true);
  };

  const handlePayment = async () => {
    if (!paymentId) return;
    setSubmitting(true);
    try {
      const updated = await process_settlement_payment(paymentId, paymentMethod, paymentRef || undefined);
      setSettlements(prev => prev.map(s => s.id === paymentId ? updated : s));
      setShowPaymentModal(false);
      setToast('Payment processed');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settlements</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Settlement</button>
      </div>
      <div className="filters">
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as SettlementStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {SETTLEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input className="filter-input" placeholder="Claim ID..." value={filters.claim_id || ''} onChange={e => setFilters(f => ({ ...f, claim_id: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={settlements} columns={columns} actions={row => (
            <div className="action-btns">
              {row.status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => handleApprove(row)} disabled={submitting}>Approve</button>}
              {row.status === 'approved' && <button className="btn btn-sm btn-primary" onClick={() => openPayment(row.id)}>Process Payment</button>}
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Settlement' : 'New Settlement'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group"><label className="form-label required">Claim</label><select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>{claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label required">Settlement Amount ($)</label><input className="form-input" type="number" min="0" step="0.01" value={form.settlement_amount} onChange={e => setForm(f => ({ ...f, settlement_amount: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label required">Payee Name</label><input className="form-input" value={form.payee_name} onChange={e => setForm(f => ({ ...f, payee_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Payment Method</label><select className="form-select" value={form.payment_method || ''} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as PaymentMethod || undefined }))}><option value="">Select...</option>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Process Payment</h2><button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Payment Method</label><select className="form-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Payment Reference</label><input className="form-input" value={paymentRef} onChange={e => setPaymentRef(e.target.value)} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handlePayment} disabled={submitting}>{submitting ? 'Processing...' : 'Process'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}