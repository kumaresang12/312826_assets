import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_payments, create_payment, update_payment, reconcile_payment, list_claims } from '../api-client';
import type { Payment, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentStatus, PaymentMethod, Claim } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

export default function PaymentsPage() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [sortBy, setSortBy] = useState<string>('payment_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showModal, setShowModal] = useState(false);
  const [editPayment, setEditPayment] = useState<Payment | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [form, setForm] = useState<PaymentCreate>({
    claim_id: '',
    payment_date: '',
    amount: 0,
    payer_id: '',
    payer_name: '',
    payment_method: 'check',
  });
  const [saving, setSaving] = useState(false);
  const [reconciling, setReconciling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PaymentListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_payments({ ...params, sort_by: sortBy as PaymentListParams['sort_by'], order: sortOrder });
      setPayments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadClaims = async () => {
    try {
      const res = await list_claims({ page_size: 100, status: 'submitted' });
      setClaims(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, sortBy, sortOrder]);

  useEffect(() => {
    loadClaims();
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const openCreateModal = () => {
    setEditPayment(null);
    setForm({
      claim_id: '',
      payment_date: '',
      amount: 0,
      payer_id: '',
      payer_name: '',
      payment_method: 'check',
    });
    setShowModal(true);
  };

  const openEditModal = (payment: Payment) => {
    setEditPayment(payment);
    setForm({
      claim_id: payment.claim_id,
      payment_date: payment.payment_date,
      amount: payment.amount,
      payer_id: payment.payer_id,
      payer_name: payment.payer_name,
      payment_method: payment.payment_method,
      check_number: payment.check_number || undefined,
      eft_trace_number: payment.eft_trace_number || undefined,
      notes: payment.notes || undefined,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editPayment) {
        const updateData: PaymentUpdate = {
          payment_date: form.payment_date,
          amount: form.amount,
          check_number: form.check_number,
          eft_trace_number: form.eft_trace_number,
          notes: form.notes,
        };
        await update_payment(editPayment.id, updateData);
        showToast('Payment updated successfully', 'success');
      } else {
        await create_payment(form);
        showToast('Payment recorded successfully', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (payment: Payment) => {
    setReconciling(payment.id);
    try {
      await reconcile_payment(payment.id);
      showToast('Payment reconciled successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setReconciling(null);
    }
  };

  const getStatusPill = (status: PaymentStatus) => {
    const colors: Record<PaymentStatus, string> = {
      pending: 'yellow',
      reconciled: 'green',
      variance: 'orange',
      written_off: 'gray',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const formatCurrency = (val: number | null) => {
    if (val === null) return '—';
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const columns: Column<Payment>[] = [
    { key: 'payment_date', header: 'Date', render: (v) => formatDate(v as string) },
    { key: 'claim_number', header: 'Claim #', render: (v, row) => <a style={{ color: 'var(--color-accent)', cursor: 'pointer' }} onClick={() => navigate(`/claims/${row.claim_id}`)}>{v}</a> },
    { key: 'patient_name', header: 'Patient' },
    { key: 'payer_name', header: 'Payer' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="currency">{formatCurrency(v as number)}</span> },
    { key: 'payment_method', header: 'Method', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as PaymentStatus) },
    { key: 'variance_amount', header: 'Variance', render: (v) => v !== null ? <span className={`currency ${(v as number) !== 0 ? 'text-warning' : ''}`}>{formatCurrency(v as number)}</span> : '—' },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          {row.status === 'pending' && (
            <button
              className="action-btn success"
              onClick={() => handleReconcile(row)}
              disabled={reconciling === row.id}
              title="Reconcile"
            >
              {reconciling === row.id ? '⏳' : '✓'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <p className="page-subtitle">Record and reconcile insurance payments</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Payment</button>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input
            type="text"
            placeholder="Search by check # or claim #..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as PaymentStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PAYMENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <input
          type="date"
          className="date-input"
          placeholder="From"
          value={filters.date_from || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          className="date-input"
          placeholder="To"
          value={filters.date_to || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
        />
      </div>

      <DataTable
        data={payments}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No payments found"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {payments.length} of {total} payments
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const p = Math.max(1, page - 2) + i;
            if (p > totalPages) return null;
            return (
              <button
                key={p}
                className={`pagination-btn ${p === page ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, page: p }))}
              >
                {p}
              </button>
            );
          })}
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPayment ? 'Edit Payment' : 'Record Payment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  {!editPayment && (
                    <div className="form-group full-width">
                      <label className="form-label">Claim <span className="required">*</span></label>
                      <select
                        className="form-input"
                        value={form.claim_id}
                        onChange={(e) => setForm((f) => ({ ...f, claim_id: e.target.value }))}
                        required
                      >
                        <option value="">Select claim...</option>
                        {claims.map((c) => (
                          <option key={c.id} value={c.id}>#{c.claim_number} - {c.patient_name} ({formatCurrency(c.total_amount)})</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="form-group">
                    <label className="form-label">Payment Date <span className="required">*</span></label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.payment_date}
                      onChange={(e) => setForm((f) => ({ ...f, payment_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount <span className="required">*</span></label>
                    <input
                      type="number"
                      className="form-input"
                      min={0}
                      step={0.01}
                      value={form.amount}
                      onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method <span className="required">*</span></label>
                    <select
                      className="form-input"
                      value={form.payment_method}
                      onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value as PaymentMethod }))}
                      required
                      disabled={!!editPayment}
                    >
                      {PAYMENT_METHOD_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  {form.payment_method === 'check' && (
                    <div className="form-group">
                      <label className="form-label">Check Number</label>
                      <input
                        type="text"
                        className="form-input"
                        value={form.check_number || ''}
                        onChange={(e) => setForm((f) => ({ ...f, check_number: e.target.value }))}
                      />
                    </div>
                  )}
                  {form.payment_method === 'eft' && (
                    <div className="form-group">
                      <label className="form-label">EFT Trace Number</label>
                      <input
                        type="text"
                        className="form-input"
                        value={form.eft_trace_number || ''}
                        onChange={(e) => setForm((f) => ({ ...f, eft_trace_number: e.target.value }))}
                      />
                    </div>
                  )}
                  {!editPayment && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Payer ID <span className="required">*</span></label>
                        <input
                          type="text"
                          className="form-input"
                          value={form.payer_id}
                          onChange={(e) => setForm((f) => ({ ...f, payer_id: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Payer Name <span className="required">*</span></label>
                        <input
                          type="text"
                          className="form-input"
                          value={form.payer_name}
                          onChange={(e) => setForm((f) => ({ ...f, payer_name: e.target.value }))}
                          required
                        />
                      </div>
                    </>
                  )}
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={form.notes || ''}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editPayment ? 'Update' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}