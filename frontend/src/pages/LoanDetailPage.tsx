import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_loan, get_loan_payments, create_loan_payment, get_loan_schedule } from '../api-client';
import type { LoanResponse, PaymentResponse, PaymentRequest, EMIScheduleResponse } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [schedule, setSchedule] = useState<EMIScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'payments' | 'schedule'>('payments');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'online',
    transaction_reference: null,
    notes: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadLoan = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_loan(id);
      setLoan(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    if (!id) return;
    try {
      const data = await get_loan_payments(id);
      setPayments(data.payments);
    } catch (err) {
      console.error('Failed to load payments:', err);
    }
  };

  const loadSchedule = async () => {
    if (!id) return;
    try {
      const data = await get_loan_schedule(id);
      setSchedule(data.schedule);
    } catch (err) {
      console.error('Failed to load schedule:', err);
    }
  };

  useEffect(() => {
    loadLoan();
    loadPayments();
  }, [id]);

  const handleTabChange = (tab: 'payments' | 'schedule') => {
    setActiveTab(tab);
    if (tab === 'schedule' && schedule.length === 0) {
      loadSchedule();
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setSubmitting(true);
      const created = await create_loan_payment(id, paymentForm);
      setPayments([created, ...payments]);
      setShowPaymentModal(false);
      setPaymentForm({
        amount: 0,
        payment_method: 'online',
        transaction_reference: null,
        notes: null,
      });
      setToast('Payment recorded successfully');
      await loadLoan(); // Refresh loan details to update outstanding balance
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN');
  };

  const formatDateTime = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-IN');
  };

  if (loading) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Loan Details</h1>
        </div>
        <div className="loading">Loading loan...</div>
      </div>
    );
  }

  if (error || !loan) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Loan Details</h1>
        </div>
        <div className="error">Error: {error || 'Loan not found'}</div>
      </div>
    );
  }

  const paymentColumns = [
    {
      key: 'payment_date' as keyof PaymentResponse,
      header: 'Date',
      render: (value: PaymentResponse[keyof PaymentResponse]) => formatDateTime(value as string),
    },
    {
      key: 'amount' as keyof PaymentResponse,
      header: 'Amount',
      render: (value: PaymentResponse[keyof PaymentResponse]) => formatCurrency(value as number),
    },
    {
      key: 'payment_method' as keyof PaymentResponse,
      header: 'Method',
      render: (value: PaymentResponse[keyof PaymentResponse]) => (
        <span className="pill pill-verified">{String(value)}</span>
      ),
    },
    {
      key: 'status' as keyof PaymentResponse,
      header: 'Status',
      render: (value: PaymentResponse[keyof PaymentResponse]) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      ),
    },
    { key: 'transaction_reference' as keyof PaymentResponse, header: 'Reference' },
  ];

  const scheduleColumns = [
    { key: 'installment_number' as keyof EMIScheduleResponse, header: 'EMI #' },
    {
      key: 'due_date' as keyof EMIScheduleResponse,
      header: 'Due Date',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatDate(value as string),
    },
    {
      key: 'emi_amount' as keyof EMIScheduleResponse,
      header: 'EMI Amount',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatCurrency(value as number),
    },
    {
      key: 'principal_amount' as keyof EMIScheduleResponse,
      header: 'Principal',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatCurrency(value as number),
    },
    {
      key: 'interest_amount' as keyof EMIScheduleResponse,
      header: 'Interest',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatCurrency(value as number),
    },
    {
      key: 'outstanding_balance' as keyof EMIScheduleResponse,
      header: 'Balance',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatCurrency(value as number),
    },
    {
      key: 'status' as keyof EMIScheduleResponse,
      header: 'Status',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Loan Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>
            + Record Payment
          </button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button style={{ float: 'right', background: 'none', border: 'none' }} onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{loan.loan_number}</h2>
          <span className={`pill pill-${loan.status}`}>{loan.status}</span>
        </div>

        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Loan ID</div>
              <div className="detail-value">{loan.id}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{loan.customer_name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Loan Type</div>
              <div className="detail-value">{loan.loan_type}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Principal Amount</div>
              <div className="detail-value">{formatCurrency(loan.principal_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Outstanding Balance</div>
              <div className="detail-value">{formatCurrency(loan.outstanding_balance)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Interest Rate</div>
              <div className="detail-value">{loan.interest_rate}%</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Tenure</div>
              <div className="detail-value">{loan.tenure_months} months</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">EMI Amount</div>
              <div className="detail-value">{formatCurrency(loan.emi_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Next Due Date</div>
              <div className="detail-value">{formatDate(loan.next_due_date)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Disbursed At</div>
              <div className="detail-value">{formatDateTime(loan.disbursed_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDateTime(loan.created_at)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="tabs">
            <div
              className={`tab ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => handleTabChange('payments')}
            >
              Payment History
            </div>
            <div
              className={`tab ${activeTab === 'schedule' ? 'active' : ''}`}
              onClick={() => handleTabChange('schedule')}
            >
              EMI Schedule
            </div>
          </div>
        </div>

        <div className="card-content">
          {activeTab === 'payments' && (
            <DataTable
              data={payments}
              columns={paymentColumns}
              emptyMessage="No payments found."
            />
          )}

          {activeTab === 'schedule' && (
            <DataTable
              data={schedule}
              columns={scheduleColumns}
              emptyMessage="No schedule found."
            />
          )}
        </div>
      </div>

      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Record Payment</h3>
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                    required
                    min="0.01"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-select"
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })}
                    required
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    value={paymentForm.transaction_reference || ''}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={paymentForm.notes || ''}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}