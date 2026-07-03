import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan, get_loan_payments, record_payment, get_customers } from '../api-client'
import { PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'
import type { Loan, Payment, PaymentCreate, Customer } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_type: 'emi',
    payment_method: 'online',
    transaction_id: '',
  });
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadLoanData();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadLoanData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [loanData, paymentsData] = await Promise.all([
        get_loan(id),
        get_loan_payments(id)
      ]);
      
      setLoan(loanData);
      setPayments(paymentsData.data);

      const customerData = await get_customers({ page_size: 1000 });
      const foundCustomer = customerData.data.find(c => c.id === loanData.customer_id);
      setCustomer(foundCustomer || null);
      
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = () => {
    if (!loan) return;
    setPaymentForm({
      amount: loan.emi_amount,
      payment_date: new Date().toISOString().split('T')[0],
      payment_type: 'emi',
      payment_method: 'online',
      transaction_id: '',
    });
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setPaymentLoading(true);
      const newPayment = await record_payment(id, paymentForm);
      setPayments(prev => [newPayment, ...prev]);
      setShowPaymentModal(false);
      setToast('Payment recorded successfully');
      loadLoanData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPaymentLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const paymentColumns: Column<Payment>[] = [
    {
      key: 'payment_date',
      header: 'Date',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'payment_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill payment-${value}`}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    {
      key: 'payment_method',
      header: 'Method',
      render: (value) => value ? String(value).replace('_', ' ').toUpperCase() : '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    { key: 'transaction_id', header: 'Transaction ID' }
  ];

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Loan Details</h1>
        </div>
        <div className="card">
          <div className="card-body">
            Loading loan details...
          </div>
        </div>
      </div>
    );
  }

  if (error || !loan) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Loan Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--danger-color)' }}>Error loading loan: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Details</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {loan.status === 'active' && (
            <button className="btn btn-primary" onClick={handleRecordPayment}>
              Record Payment
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Loan #{loan.loan_number}</h2>
          <span className={`status-pill status-${loan.status}`}>
            {loan.status.toUpperCase()}
          </span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Loan ID</div>
              <div className="detail-value">{loan.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{customer ? customer.name : 'Unknown Customer'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Loan Type</div>
              <div className="detail-value">{loan.loan_type.toUpperCase()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Principal Amount</div>
              <div className="detail-value currency">{formatCurrency(loan.principal_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Interest Rate</div>
              <div className="detail-value">{loan.interest_rate}% p.a.</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tenure</div>
              <div className="detail-value">{loan.tenure_months} months</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">EMI Amount</div>
              <div className="detail-value currency">{formatCurrency(loan.emi_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Outstanding Balance</div>
              <div className="detail-value currency">{formatCurrency(loan.outstanding_balance)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Next EMI Date</div>
              <div className="detail-value">{formatDate(loan.next_emi_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Disbursement Date</div>
              <div className="detail-value">{formatDate(loan.disbursement_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDateTime(loan.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDateTime(loan.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Payment History</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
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
              <button onClick={() => setShowPaymentModal(false)}>&times;</button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      className="form-input"
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={paymentForm.amount}
                      onChange={e => setPaymentForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date *</label>
                    <input
                      className="form-input"
                      type="date"
                      required
                      value={paymentForm.payment_date}
                      onChange={e => setPaymentForm(prev => ({ ...prev, payment_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Type *</label>
                    <select
                      className="form-select"
                      required
                      value={paymentForm.payment_type}
                      onChange={e => setPaymentForm(prev => ({ ...prev, payment_type: e.target.value as any }))}
                    >
                      {PAYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select
                      className="form-select"
                      value={paymentForm.payment_method || ''}
                      onChange={e => setPaymentForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                    >
                      <option value="">Select Method</option>
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>
                          {method.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Transaction ID</label>
                    <input
                      className="form-input"
                      value={paymentForm.transaction_id || ''}
                      onChange={e => setPaymentForm(prev => ({ ...prev, transaction_id: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={paymentLoading}>
                  {paymentLoading ? <span className="loading-spinner"></span> : null}
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}