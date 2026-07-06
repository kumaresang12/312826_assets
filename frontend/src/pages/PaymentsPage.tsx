import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, create_payment, update_payment, get_users, get_enrollments } from '../api-client'
import type { PaymentResponse, CreatePaymentRequest, UpdatePaymentRequest, PaymentListParams, UserResponse, EnrollmentResponse } from '../types'
import { PAYMENT_TYPE_OPTIONS, PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editPayment, setEditPayment] = useState<PaymentResponse | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({});
  const [form, setForm] = useState<CreatePaymentRequest>({
    user_id: '',
    enrollment_id: '',
    payment_type: 'tuition',
    amount: 0,
    currency: 'USD',
    payment_method: 'credit_card',
    due_date: ''
  });
  const [statusForm, setStatusForm] = useState<UpdatePaymentRequest>({
    status: 'pending',
    stripe_payment_intent_id: '',
    transaction_fee: 0,
    paid_at: '',
    failure_reason: '',
    refund_amount: 0
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [paymentsData, usersData, enrollmentsData] = await Promise.all([
        get_payments(filters),
        get_users(),
        get_enrollments()
      ]);
      setPayments(paymentsData.payments);
      setUsers(usersData.users);
      setEnrollments(enrollmentsData.enrollments);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.first_name} ${user.last_name}` : 'Unknown';
  };

  const handleCreate = async () => {
    try {
      const newPayment = await create_payment(form);
      setPayments([newPayment, ...payments]);
      setShowModal(false);
      resetForm();
      setToast('Payment created successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleStatusUpdate = (payment: PaymentResponse) => {
    setEditPayment(payment);
    setStatusForm({
      status: payment.status,
      stripe_payment_intent_id: payment.stripe_payment_intent_id || '',
      transaction_fee: payment.transaction_fee || 0,
      paid_at: payment.paid_at || '',
      failure_reason: payment.failure_reason || '',
      refund_amount: payment.refund_amount || 0
    });
    setShowStatusModal(true);
  };

  const handleUpdate = async () => {
    if (!editPayment) return;
    try {
      const updatedPayment = await update_payment(editPayment.id, statusForm);
      setPayments(payments.map(p => p.id === editPayment.id ? updatedPayment : p));
      setShowStatusModal(false);
      setEditPayment(null);
      setToast('Payment updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      user_id: '',
      enrollment_id: '',
      payment_type: 'tuition',
      amount: 0,
      currency: 'USD',
      payment_method: 'credit_card',
      due_date: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'pending': return `${baseClass} status-pending`;
      case 'completed': return `${baseClass} status-completed`;
      case 'failed': return `${baseClass} status-failed`;
      case 'refunded': return `${baseClass} status-refunded`;
      default: return baseClass;
    }
  };

  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'user_id', header: 'User', render: (value) => getUserName(String(value)) },
    { key: 'payment_type', header: 'Type', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'amount', header: 'Amount', render: (value) => `$${Number(value).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusBadge(String(value))}>{String(value)}</span> },
    { key: 'due_date', header: 'Due Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'paid_at', header: 'Paid At', render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleStatusUpdate(row)} title="Update Status">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Payment
        </button>
      </div>

      <div className="card filters-card">
        <div className="card-header">
          <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
            <h3 className="card-title">Filters</h3>
            <span>{openSections.filters ? '−' : '+'}</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-content">
            <div className="filters-content">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                >
                  <option value="">All Statuses</option>
                  {PAYMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Type</label>
                <select
                  className="form-select"
                  value={filters.payment_type || ''}
                  onChange={(e) => setFilters({ ...filters, payment_type: e.target.value as any || undefined })}
                >
                  <option value="">All Types</option>
                  {PAYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">User</label>
                <select
                  className="form-select"
                  value={filters.user_id || ''}
                  onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
                >
                  <option value="">All Users</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <DataTable data={payments} columns={columns} loading={loading} emptyMessage="No payments found" />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">New Payment</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); resetForm(); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">User *</label>
                <select
                  className="form-select"
                  value={form.user_id}
                  onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                >
                  <option value="">Select User</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment (Optional)</label>
                <select
                  className="form-select"
                  value={form.enrollment_id || ''}
                  onChange={(e) => setForm({ ...form, enrollment_id: e.target.value })}
                >
                  <option value="">Select Enrollment</option>
                  {enrollments.map(enrollment => (
                    <option key={enrollment.id} value={enrollment.id}>{enrollment.enrollment_number}</option>
                  ))}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Payment Type *</label>
                  <select
                    className="form-select"
                    value={form.payment_type}
                    onChange={(e) => setForm({ ...form, payment_type: e.target.value as any })}
                  >
                    {PAYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-select"
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value as any })}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <input
                    className="form-input"
                    type="text"
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {showStatusModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Update Payment Status</h2>
              <button className="modal-close" onClick={() => { setShowStatusModal(false); setEditPayment(null); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={statusForm.status || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as any })}
                >
                  {PAYMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Stripe Payment Intent ID</label>
                <input
                  className="form-input"
                  type="text"
                  value={statusForm.stripe_payment_intent_id || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, stripe_payment_intent_id: e.target.value })}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Transaction Fee</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={statusForm.transaction_fee || 0}
                    onChange={(e) => setStatusForm({ ...statusForm, transaction_fee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Refund Amount</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={statusForm.refund_amount || 0}
                    onChange={(e) => setStatusForm({ ...statusForm, refund_amount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Paid At</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  value={statusForm.paid_at || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, paid_at: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Failure Reason</label>
                <textarea
                  className="form-textarea"
                  value={statusForm.failure_reason || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, failure_reason: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowStatusModal(false); setEditPayment(null); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}

export default PaymentsPage;