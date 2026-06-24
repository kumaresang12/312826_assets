import { useState, useEffect } from 'react';
import { list_payments, create_payment, list_students, list_fees, get_payment } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentListParams, StudentResponse, FeeResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [fees, setFees] = useState<FeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ student_id: '', status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingPayment, setViewingPayment] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ fee_id: '', amount: 0, payment_method: 'CREDIT_CARD' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [studentsRes, feesRes] = await Promise.all([
          list_students({ page_size: 100 }),
          list_fees({ page_size: 100 }),
        ]);
        setStudents(studentsRes.items);
        setFees(feesRes.items);
      } catch (e) { console.error(e); }
    };
    loadData();
  }, []);
  useEffect(() => {
    loadPayments();
  }, [filters]);
  const loadPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: PaymentListParams = {};
      if (filters.student_id) cleanFilters.student_id = filters.student_id;
      if (filters.status) cleanFilters.status = filters.status;
      cleanFilters.page = filters.page;
      cleanFilters.page_size = filters.page_size;
      const res = await list_payments(cleanFilters);
      setPayments(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setForm({ fee_id: '', amount: 0, payment_method: 'CREDIT_CARD' });
    setShowModal(true);
  };
  const openViewModal = async (payment: PaymentResponse) => {
    try {
      const fullPayment = await get_payment(payment.id);
      setViewingPayment(fullPayment);
      setShowViewModal(true);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      await create_payment(form);
      showToast('Payment recorded');
      setShowModal(false);
      loadPayments();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number) => `$${v.toFixed(2)}`;
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'student_name', header: 'Student' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'payment_method', header: 'Method', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Payment</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.student_id || ''}
          onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Students</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as PaymentListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {PAYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading payments...</div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={payments}
            columns={columns}
            actions={(row) => (
              <button className="btn-icon" title="View" onClick={() => openViewModal(row)}>👁</button>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {payments.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-secondary" disabled={payments.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Fee</label>
                <select className="form-select" value={form.fee_id} onChange={(e) => setForm({ ...form, fee_id: e.target.value })}>
                  <option value="">Select fee</option>
                  {fees.filter(f => f.balance_due > 0).map((f) => (
                    <option key={f.id} value={f.id}>{f.fee_number} — {f.student_name} — {formatCurrency(f.balance_due)} due</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input className="form-input" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Payment Method</label>
                <select className="form-select" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value as PaymentCreate['payment_method'] })}>
                  {PAYMENT_METHOD_OPTIONS.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction Reference</label>
                <input className="form-input" value={form.transaction_reference || ''} onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.fee_id || !form.amount}>
                {saving ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showViewModal && viewingPayment && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Payment Details</h2>
              <button className="btn-icon" onClick={() => setShowViewModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="detail-item">
                  <div className="detail-label">Payment #</div>
                  <div className="detail-value">{viewingPayment.payment_number}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Student</div>
                  <div className="detail-value">{viewingPayment.student_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Amount</div>
                  <div className="detail-value">{formatCurrency(viewingPayment.amount)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Method</div>
                  <div className="detail-value">{viewingPayment.payment_method.replace(/_/g, ' ')}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value"><span className={`pill pill-${viewingPayment.status.toLowerCase()}`}>{viewingPayment.status}</span></div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">{formatDate(viewingPayment.created_at)}</div>
                </div>
                {viewingPayment.transaction_reference && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-label">Transaction Reference</div>
                    <div className="detail-value">{viewingPayment.transaction_reference}</div>
                  </div>
                )}
                {viewingPayment.notes && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-label">Notes</div>
                    <div className="detail-value">{viewingPayment.notes}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}