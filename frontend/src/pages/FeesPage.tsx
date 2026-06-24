import { useState, useEffect } from 'react';
import { list_fees, create_fee, update_fee, delete_fee, list_students, create_payment } from '../api-client';
import type { FeeResponse, FeeCreate, FeeUpdate, FeeListParams, StudentResponse, PaymentCreate } from '../types';
import { FEE_TYPE_OPTIONS, FEE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function FeesPage() {
  const [fees, setFees] = useState<FeeResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<FeeListParams>({ student_id: '', status: undefined, fee_type: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingFee, setEditingFee] = useState<FeeResponse | null>(null);
  const [selectedFee, setSelectedFee] = useState<FeeResponse | null>(null);
  const [form, setForm] = useState<FeeCreate>({ student_id: '', fee_type: 'ONE_TIME', amount: 0, due_date: '' });
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ fee_id: '', amount: 0, payment_method: 'CREDIT_CARD' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const res = await list_students({ page_size: 100 });
        setStudents(res.items);
      } catch (e) { console.error(e); }
    };
    loadStudents();
  }, []);
  useEffect(() => {
    loadFees();
  }, [filters]);
  const loadFees = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: FeeListParams = {};
      if (filters.student_id) cleanFilters.student_id = filters.student_id;
      if (filters.status) cleanFilters.status = filters.status;
      if (filters.fee_type) cleanFilters.fee_type = filters.fee_type;
      cleanFilters.page = filters.page;
      cleanFilters.page_size = filters.page_size;
      const res = await list_fees(cleanFilters);
      setFees(res.items);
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
    setEditingFee(null);
    setForm({ student_id: '', fee_type: 'ONE_TIME', amount: 0, due_date: '' });
    setShowModal(true);
  };
  const openEditModal = (fee: FeeResponse) => {
    setEditingFee(fee);
    setForm({
      student_id: fee.student_id,
      fee_type: fee.fee_type,
      description: fee.description || '',
      amount: fee.amount,
      tax_amount: fee.tax_amount,
      due_date: fee.due_date,
      discount_code: fee.discount_code || '',
      waiver_percentage: fee.waiver_percentage || undefined,
    });
    setShowModal(true);
  };
  const openPaymentModal = (fee: FeeResponse) => {
    setSelectedFee(fee);
    setPaymentForm({ fee_id: fee.id, amount: fee.balance_due, payment_method: 'CREDIT_CARD' });
    setShowPaymentModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingFee) {
        const payload: FeeUpdate = {
          fee_type: form.fee_type,
          description: form.description || undefined,
          amount: form.amount,
          tax_amount: form.tax_amount,
          due_date: form.due_date,
          discount_code: form.discount_code || undefined,
          waiver_percentage: form.waiver_percentage,
        };
        await update_fee(editingFee.id, payload);
        showToast('Fee updated');
      } else {
        await create_fee(form);
        showToast('Fee created');
      }
      setShowModal(false);
      loadFees();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleSavePayment = async () => {
    setSaving(true);
    try {
      await create_payment(paymentForm);
      showToast('Payment recorded');
      setShowPaymentModal(false);
      loadFees();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (fee: FeeResponse) => {
    if (!window.confirm(`Delete fee "${fee.fee_number}"?`)) return;
    try {
      await delete_fee(fee.id);
      showToast('Fee deleted');
      loadFees();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number) => `$${v.toFixed(2)}`;
  const columns: Column<FeeResponse>[] = [
    { key: 'fee_number', header: 'Fee #' },
    { key: 'student_name', header: 'Student' },
    { key: 'fee_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'balance_due', header: 'Balance', render: (v) => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Fees</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Fee</button>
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
          onChange={(e) => setFilters({ ...filters, status: e.target.value as FeeListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {FEE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.fee_type || ''}
          onChange={(e) => setFilters({ ...filters, fee_type: e.target.value as FeeListParams['fee_type'] || undefined, page: 1 })}
        >
          <option value="">All Types</option>
          {FEE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading fees...</div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={fees}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn-icon" title="Record Payment" onClick={() => openPaymentModal(row)}>💳</button>
                <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {fees.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-secondary" disabled={fees.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingFee ? 'Edit Fee' : 'Add Fee'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editingFee && (
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select className="form-select" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                    <option value="">Select student</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Fee Type</label>
                <select className="form-select" value={form.fee_type} onChange={(e) => setForm({ ...form, fee_type: e.target.value as FeeCreate['fee_type'] })}>
                  {FEE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input className="form-input" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tax Amount</label>
                <input className="form-input" type="number" step="0.01" value={form.tax_amount || 0} onChange={(e) => setForm({ ...form, tax_amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input className="form-input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Discount Code</label>
                <input className="form-input" value={form.discount_code || ''} onChange={(e) => setForm({ ...form, discount_code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Waiver Percentage</label>
                <input className="form-input" type="number" min="0" max="100" value={form.waiver_percentage || ''} onChange={(e) => setForm({ ...form, waiver_percentage: parseFloat(e.target.value) || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || (!editingFee && !form.student_id) || !form.amount || !form.due_date}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showPaymentModal && selectedFee && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="btn-icon" onClick={() => setShowPaymentModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Recording payment for {selectedFee.fee_number} — Balance: {formatCurrency(selectedFee.balance_due)}</p>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input className="form-input" type="number" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Payment Method</label>
                <select className="form-select" value={paymentForm.payment_method} onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentCreate['payment_method'] })}>
                  {PAYMENT_METHOD_OPTIONS.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction Reference</label>
                <input className="form-input" value={paymentForm.transaction_reference || ''} onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={paymentForm.notes || ''} onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSavePayment} disabled={saving || !paymentForm.amount}>
                {saving ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}