import { useState, useEffect } from 'react';
import { get_loans, record_payment } from '../api-client';
import type { LoanResponse, LoanListParams, PaymentCreateRequest } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LoanListParams>({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanResponse | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentCreateRequest>({
    loan_id: '',
    amount: 0,
    payment_method: 'UPI'
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadLoans();
  }, [filters]);

  const loadLoans = async () => {
    setLoading(true);
    try {
      const response = await get_loans(filters);
      setLoans(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleMakePayment = async () => {
    try {
      await record_payment(paymentForm);
      setShowPaymentModal(false);
      setSelectedLoan(null);
      setPaymentForm({
        loan_id: '',
        amount: 0,
        payment_method: 'UPI'
      });
      setToast('Payment recorded successfully');
      loadLoans();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openPaymentModal = (loan: LoanResponse) => {
    setSelectedLoan(loan);
    setPaymentForm({
      loan_id: loan.id,
      amount: loan.emi_amount,
      payment_method: 'UPI',
      payment_date: new Date().toISOString().split('T')[0]
    });
    setShowPaymentModal(true);
  };

  const columns: Column<LoanResponse>[] = [
    { key: 'id', header: 'Loan ID', render: (value) => String(value).slice(0, 8) },
    {
      key: 'loan_type',
      header: 'Type',
      render: (value) => (
        <span className={`loan-type-${String(value).toLowerCase()} status-pill`}>
          {String(value)}
        </span>
      )
    },
    { key: 'principal_amount', header: 'Principal', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'outstanding_balance', header: 'Outstanding', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'emi_amount', header: 'EMI', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'interest_rate', header: 'Rate', render: (value) => `${Number(value)}%` },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-primary" 
          onClick={() => openPaymentModal(row)}
          disabled={row.status !== 'ACTIVE'}
        >
          Make Payment
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Active Loans</h1>
        <p className="page-subtitle">Manage your active loans and payments</p>
      </div>

      <div className="filters">
        <div className="filters-row">
          <div className="form-group">
            <label className="form-label">Loan Type</label>
            <select
              className="form-select"
              value={filters.loan_type || ''}
              onChange={(e) => setFilters({ ...filters, loan_type: e.target.value as any })}
            >
              <option value="">All Types</option>
              {LOAN_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {LOAN_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-outline" onClick={loadLoans}>
            Refresh
          </button>
        </div>
      </div>

      <DataTable data={loans} columns={columns} loading={loading} />

      {showPaymentModal && selectedLoan && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Make Payment - {selectedLoan.loan_type} Loan</h3>
              <button onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Outstanding Balance</label>
                <div style={{ padding: '0.5rem', background: 'var(--background)', borderRadius: '0.375rem' }}>
                  ₹{selectedLoan.outstanding_balance.toLocaleString()}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group full-width">
                  <label className="form-label">Payment Amount</label>
                  <input
                    type="number"
                    className="form-input"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="form-select"
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value as any})}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={paymentForm.reference_number || ''}
                  onChange={(e) => setPaymentForm({...paymentForm, reference_number: e.target.value})}
                  placeholder="Transaction reference number"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={paymentForm.payment_date || ''}
                  onChange={(e) => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary" onClick={handleMakePayment}>
                  Record Payment
                </button>
                <button className="btn btn-outline" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}