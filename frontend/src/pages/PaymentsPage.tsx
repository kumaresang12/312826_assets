import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_payments, create_payment, get_payment, get_loans } from '../api-client';
import type { PaymentResponse, PaymentRequest, PaymentListParams, LoanResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentRequest>({
    loan_id: '',
    amount: 0,
    payment_method: 'bank_transfer',
    payment_reference: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadPayments = async (params: PaymentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_payments(params);
      setPayments(response.payments);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadLoans = async () => {
    try {
      const response = await get_loans({ status: 'active' });
      setLoans(response.loans);
    } catch (e) {
      console.error('Failed to load loans:', e);
    }
  };

  useEffect(() => {
    loadPayments(filters);
  }, [filters]);

  useEffect(() => {
    loadLoans();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_payment(form);
      setPayments([...payments, created]);
      setToast('Payment processed successfully');
      setShowModal(false);
      setForm({
        loan_id: '',
        amount: 0,
        payment_method: 'bank_transfer',
        payment_reference: '',
      });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetails = async (payment: PaymentResponse) => {
    try {
      const details = await get_payment(payment.id);
      setSelectedPayment(details);
      setShowDetailModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getLoanNumber = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    return loan ? loan.loan_number : 'Unknown';
  };

  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment Number' },
    {
      key: 'loan_id',
      header: 'Loan Number',
      render: (value) => getLoanNumber(String(value))
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `₹${Number(value).toLocaleString('en-IN')}`
    },
    {
      key: 'payment_method',
      header: 'Payment Method',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'processed_at',
      header: 'Processed At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleViewDetails(row)}
        >
          Details
        </button>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading payments...</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setForm({
              loan_id: '',
              amount: 0,
              payment_method: 'bank_transfer',
              payment_reference: '',
            });
            setShowModal(true);
          }}
        >
          + Process Payment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan ID</label>
          <input
            type="text"
            className="input"
            placeholder="Enter loan ID..."
            value={filters.loan_id || ''}
            onChange={(e) => setFilters({ ...filters, loan_id: e.target.value })}
          />
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}

      <DataTable data={payments} columns={columns} />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Loan *</label>
                  <select
                    className="form-input"
                    required
                    value={form.loan_id}
                    onChange={(e) => setForm({ ...form, loan_id: e.target.value })}
                  >
                    <option value="">Select Loan</option>
                    {loans.map(loan => (
                      <option key={loan.id} value={loan.id}>
                        {loan.loan_number} - ₹{loan.amount.toLocaleString('en-IN')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.amount || ''}
                    onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-input"
                    required
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value as any })}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>
                        {method.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={form.payment_reference}
                    onChange={(e) => setForm({ ...form, payment_reference: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Processing...' : 'Process Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && selectedPayment && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Payment Details</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowDetailModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Payment Number</label>
                <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                  {selectedPayment.payment_number}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Loan ID</label>
                <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                  {selectedPayment.loan_id}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                  ₹{selectedPayment.amount.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                  {selectedPayment.payment_method.replace('_', ' ')}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <div>
                  <span className={`status-pill status-${selectedPayment.status}`}>
                    {selectedPayment.status}
                  </span>
                </div>
              </div>
              {selectedPayment.transaction_id && (
                <div className="form-group">
                  <label className="form-label">Transaction ID</label>
                  <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                    {selectedPayment.transaction_id}
                  </div>
                </div>
              )}
              {selectedPayment.payment_reference && (
                <div className="form-group">
                  <label className="form-label">Payment Reference</label>
                  <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                    {selectedPayment.payment_reference}
                  </div>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Created At</label>
                <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                  {new Date(selectedPayment.created_at).toLocaleString()}
                </div>
              </div>
              {selectedPayment.processed_at && (
                <div className="form-group">
                  <label className="form-label">Processed At</label>
                  <div className="form-input" style={{ background: 'var(--gray-100)' }}>
                    {new Date(selectedPayment.processed_at).toLocaleString()}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowDetailModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}