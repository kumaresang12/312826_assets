import { useState, useEffect } from 'react';
import { list_payments, create_payment, update_payment, list_claims } from '../api-client';
import type { PaymentResponse, PaymentListParams, PaymentCreateRequest, PaymentUpdateRequest, ClaimResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDateTime = (d: string | null) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
const statusPill = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
};
const methodLabel = (m: string) => {
  const map: Record<string, string> = { ach: 'ACH', wire: 'Wire', check: 'Check', debit_card: 'Debit Card' };
  return map[m] || m;
};
export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [approvedClaims, setApprovedClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponse | null>(null);
  const [createForm, setCreateForm] = useState<PaymentCreateRequest>({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '' });
  const [editForm, setEditForm] = useState<PaymentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: PaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_payments(p);
      setPayments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadApprovedClaims = async () => {
    try {
      const res = await list_claims({ status: 'approved', page_size: 100 });
      setApprovedClaims(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadApprovedClaims(); }, []);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_payment(createForm);
      showToast('Payment created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '' });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingPayment) return;
    setSubmitting(true);
    try {
      await update_payment(editingPayment.id, editForm);
      showToast('Payment updated successfully', 'success');
      setShowEditModal(false);
      setEditingPayment(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = (payment: PaymentResponse) => {
    setEditingPayment(payment);
    setEditForm({ status: payment.status, notes: payment.notes, failure_reason: payment.failure_reason });
    setShowEditModal(true);
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_reference', header: 'Reference' },
    { key: 'claim_number', header: 'Claim #' },
    { key: 'payee_name', header: 'Payee' },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'payment_method', header: 'Method', render: v => methodLabel(String(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'processed_at', header: 'Processed', render: v => formatDateTime(v as string | null) },
    { key: 'id' as keyof PaymentResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Payment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.payment_method || ''} onChange={e => setFilters(f => ({ ...f, payment_method: e.target.value as PaymentListParams['payment_method'] || undefined, page: 1 }))}>
          <option value="">All Methods</option>
          {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{methodLabel(m)}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<PaymentResponse> data={payments} columns={columns} loading={loading} onRowClick={openEdit} emptyMessage="No payments found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {payments.length} of {total} payments</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
              })}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Payment</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Claim <span className="required">*</span></label>
                <select className="form-select" value={createForm.claim_id} onChange={e => setCreateForm(f => ({ ...f, claim_id: e.target.value }))}>
                  <option value="">Select approved claim</option>
                  {approvedClaims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.policyholder_name} ({formatCurrency(c.approved_amount || c.claim_amount)})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.amount} onChange={e => setCreateForm(f => ({ ...f, amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method <span className="required">*</span></label>
                <select className="form-select" value={createForm.payment_method} onChange={e => setCreateForm(f => ({ ...f, payment_method: e.target.value as PaymentCreateRequest['payment_method'] }))}>
                  {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{methodLabel(m)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Payee Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.payee_name} onChange={e => setCreateForm(f => ({ ...f, payee_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Account Last 4 Digits</label>
                <input type="text" className="form-input" maxLength={4} value={createForm.payee_account_last_four || ''} onChange={e => setCreateForm(f => ({ ...f, payee_account_last_four: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.claim_id || !createForm.payee_name || createForm.amount <= 0}>{submitting ? 'Creating...' : 'Create Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingPayment && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Payment</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-field" style={{ marginBottom: '1rem' }}>
                <div className="detail-field-label">Payment Reference</div>
                <div className="detail-field-value">{editingPayment.payment_reference}</div>
              </div>
              <div className="detail-field" style={{ marginBottom: '1rem' }}>
                <div className="detail-field-label">Amount</div>
                <div className="detail-field-value">{formatCurrency(editingPayment.amount)}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PaymentUpdateRequest['status'] }))}>
                  {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {editForm.status === 'failed' && (
                <div className="form-group">
                  <label className="form-label">Failure Reason <span className="required">*</span></label>
                  <input type="text" className="form-input" value={editForm.failure_reason || ''} onChange={e => setEditForm(f => ({ ...f, failure_reason: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting || (editForm.status === 'failed' && !editForm.failure_reason)}>{submitting ? 'Saving...' : 'Update Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}