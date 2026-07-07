import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_loan, get_loan_payments, create_manual_payment } from '../api-client';
import type { LoanResponse, PaymentResponse, PaymentRequest } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'UPI',
    transaction_reference: '',
    payment_date: new Date().toISOString().split('T')[0]
  });

  const loadLoanData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [loanData, paymentsData] = await Promise.all([
        get_loan(id),
        get_loan_payments(id)
      ]);
      setLoan(loanData);
      setPayments(paymentsData);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoanData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await create_manual_payment(id, paymentForm);
      setShowPaymentModal(false);
      setPaymentForm({
        amount: 0,
        payment_method: 'UPI',
        transaction_reference: '',
        payment_date: new Date().toISOString().split('T')[0]
      });
      setToast('Payment recorded successfully');
      loadLoanData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const formatDate = (dateStr: string | null) => 
    dateStr ? new Date(dateStr).toLocaleDateString('en-IN') : '-';

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status.toLowerCase().replace('_', '-')}`}>
      {status}
    </span>
  );

  const paymentColumns: Column<PaymentResponse>[] = [
    { 
      key: 'payment_date', 
      header: 'Payment Date',
      render: (value) => formatDate(value as string)
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => formatCurrency(value as number)
    },
    { key: 'payment_method', header: 'Method' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as string)
    },
    { key: 'transaction_reference', header: 'Reference' },
    { 
      key: 'principal_component', 
      header: 'Principal',
      render: (value) => value ? formatCurrency(value as number) : '-'
    },
    { 
      key: 'interest_component', 
      header: 'Interest',
      render: (value) => value ? formatCurrency(value as number) : '-'
    }
  ];

  if (loading) return <div className="loading">Loading loan details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!loan) return <div className="error">Loan not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back to Loans
      </button>

      <div className="page-header">
        <div>
          <h1 className="page-title">Loan #{loan.loan_number}</h1>
          <p style={{ color: 'var(--text-light)', marginTop: '0.5rem' }}>
            {loan.customer_name} • Disbursed on {formatDate(loan.disbursement_date)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowPaymentModal(true)}
            disabled={loan.status !== 'ACTIVE'}
          >
            Record Payment
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Status</div>
          <div className="detail-value">{getStatusPill(loan.status)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Principal Amount</div>
          <div className="detail-value currency">{formatCurrency(loan.principal_amount)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Interest Rate</div>
          <div className="detail-value">{loan.interest_rate}% per annum</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Tenure</div>
          <div className="detail-value">{loan.tenure_months} months</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Monthly EMI</div>
          <div className="detail-value currency">{formatCurrency(loan.monthly_emi)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Outstanding Balance</div>
          <div className="detail-value currency">{formatCurrency(loan.outstanding_balance)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Next Due Date</div>
          <div className="detail-value">{formatDate(loan.next_due_date)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Disbursement Date</div>
          <div className="detail-value">{formatDate(loan.disbursement_date)}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Payment History</h2>
        </div>
        <div className="card-content">
          <DataTable
            data={payments}
            columns={paymentColumns}
            emptyMessage="No payments recorded yet"
          />
        </div>
      </div>

      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
            </div>
            <form onSubmit={handlePayment}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0.01"
                      step="0.01"
                      value={paymentForm.amount}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method *</label>
                    <select
                      className="form-select"
                      required
                      value={paymentForm.payment_method}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                    >
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>{method}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction Reference *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={paymentForm.transaction_reference}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, transaction_reference: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={paymentForm.payment_date || ''}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, payment_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}