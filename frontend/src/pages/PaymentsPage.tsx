import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, record_payment, get_loans } from '../api-client'
import { PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types'
import type { PaymentResponse, PaymentsListParams, PaymentRequest, LoanResponse, PaymentStatus } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [filters, setFilters] = useState<PaymentsListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<PaymentStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<PaymentRequest>({
    loan_id: '',
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'ach',
    reference_number: '',
  });
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: PaymentsListParams = {}) => {
    setLoading(true);
    try {
      const [paymentsData, loansData] = await Promise.all([
        get_payments(params),
        get_loans({ page_size: 100 })
      ]);
      setPayments(paymentsData.payments);
      setLoans(loansData.loans);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses : undefined });
  }, [filters, selectedStatuses]);

  const handleFilterChange = (key: keyof PaymentsListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleStatusChange = (status: PaymentStatus, checked: boolean) => {
    if (checked) {
      setSelectedStatuses(prev => [...prev, status]);
    } else {
      setSelectedStatuses(prev => prev.filter(s => s !== status));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await record_payment(form);
      setPayments(prev => [created, ...prev]);
      setShowCreateModal(false);
      setToast('Payment recorded successfully');
      setForm({
        loan_id: '',
        amount: 0,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'ach',
        reference_number: '',
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<PaymentResponse>[] = [
    { key: 'loan_number', header: 'Loan Number' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    { 
      key: 'payment_date', 
      header: 'Payment Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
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
    { 
      key: 'payment_method', 
      header: 'Method',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary" onClick={() => navigate(`/payments/${row.id}`)}>
          Details
        </button>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Record Payment
        </button>
      </div>

      <div className="filters">
        <select 
          className="select" 
          value={filters.loan_id || ''}
          onChange={(e) => handleFilterChange('loan_id', e.target.value)}
        >
          <option value="">All Loans</option>
          {loans.map(loan => (
            <option key={loan.id} value={loan.id}>
              {loan.loan_number} - {loan.customer_name}
            </option>
          ))}
        </select>
        <div className="checkbox-group">
          <strong>Status:</strong>
          {PAYMENT_STATUS_OPTIONS.map(status => (
            <label key={status} className="checkbox-item">
              <input 
                type="checkbox" 
                checked={selectedStatuses.includes(status)}
                onChange={(e) => handleStatusChange(status, e.target.checked)}
              />
              {status.toUpperCase()}
            </label>
          ))}
        </div>
        <button className="btn btn-secondary" onClick={() => loadData({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses : undefined })}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={payments} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Loan *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.loan_id}
                  onChange={(e) => setForm(prev => ({ ...prev, loan_id: e.target.value }))}
                >
                  <option value="">Select Loan</option>
                  {loans.map(loan => (
                    <option key={loan.id} value={loan.id}>
                      {loan.loan_number} - {loan.customer_name}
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
                  value={form.amount}
                  onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Date *</label>
                <input 
                  type="date" 
                  className="form-input" 
                  required
                  value={form.payment_date}
                  onChange={(e) => setForm(prev => ({ ...prev, payment_date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select 
                  className="form-input" 
                  value={form.payment_method}
                  onChange={(e) => setForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                >
                  {PAYMENT_METHOD_OPTIONS.map(method => (
                    <option key={method} value={method}>
                      {method.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={50}
                  value={form.reference_number}
                  onChange={(e) => setForm(prev => ({ ...prev, reference_number: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}