import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_loans, create_loan, update_loan, get_customers, get_loan_emi_schedule } from '../api-client';
import type { LoanResponse, LoanRequest, LoanUpdateRequest, LoanListParams, CustomerResponse, EMIScheduleResponse } from '../types';
import { LOAN_STATUS_OPTIONS, PRODUCT_TYPE_OPTIONS } from '../types';

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showEMIModal, setShowEMIModal] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanResponse | null>(null);
  const [emiSchedule, setEmiSchedule] = useState<EMIScheduleResponse | null>(null);
  const [form, setForm] = useState<LoanRequest>({
    customer_id: '',
    product_type: 'personal',
    amount: 0,
    purpose: '',
    term_months: 12,
    requested_rate: 0,
  });
  const [updateForm, setUpdateForm] = useState<LoanUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadLoans = async (params: LoanListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_loans(params);
      setLoans(response.loans);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers();
      setCustomers(response.customers);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  useEffect(() => {
    loadLoans(filters);
  }, [filters]);

  useEffect(() => {
    loadCustomers();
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
      if (editingLoan) {
        const updated = await update_loan(editingLoan.id, updateForm);
        setLoans(loans.map(l => l.id === updated.id ? updated : l));
        setToast('Loan updated successfully');
      } else {
        const created = await create_loan(form);
        setLoans([...loans, created]);
        setToast('Loan created successfully');
      }
      setShowModal(false);
      setEditingLoan(null);
      setForm({
        customer_id: '',
        product_type: 'personal',
        amount: 0,
        purpose: '',
        term_months: 12,
        requested_rate: 0,
      });
      setUpdateForm({});
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (loan: LoanResponse) => {
    setEditingLoan(loan);
    setUpdateForm({
      status: loan.status,
      approved_amount: loan.approved_amount || 0,
      approved_rate: loan.approved_rate || 0,
      term_months: loan.term_months || 12,
    });
    setShowModal(true);
  };

  const handleViewEMI = async (loan: LoanResponse) => {
    try {
      const schedule = await get_loan_emi_schedule(loan.id);
      setEmiSchedule(schedule);
      setShowEMIModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? `${customer.first_name} ${customer.last_name}` : 'Unknown';
  };

  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan Number' },
    {
      key: 'customer_id',
      header: 'Customer',
      render: (value) => getCustomerName(String(value))
    },
    {
      key: 'product_type',
      header: 'Product Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `₹${Number(value).toLocaleString('en-IN')}`
    },
    {
      key: 'approved_amount',
      header: 'Approved Amount',
      render: (value) => value ? `₹${Number(value).toLocaleString('en-IN')}` : 'N/A'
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
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleViewEMI(row)}
          >
            EMI Schedule
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading loans...</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingLoan(null);
            setForm({
              customer_id: '',
              product_type: 'personal',
              amount: 0,
              purpose: '',
              term_months: 12,
              requested_rate: 0,
            });
            setShowModal(true);
          }}
        >
          + New Loan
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
            {LOAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Product Type</label>
          <select
            className="select"
            value={filters.product_type || ''}
            onChange={(e) => setFilters({ ...filters, product_type: e.target.value as any })}
          >
            <option value="">All Types</option>
            {PRODUCT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}

      <DataTable data={loans} columns={columns} />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingLoan ? 'Update Loan' : 'New Loan'}
              </h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {editingLoan ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-input"
                        value={updateForm.status || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                      >
                        {LOAN_STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Approved Amount</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        value={updateForm.approved_amount || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, approved_amount: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Approved Rate (%)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        step="0.01"
                        value={updateForm.approved_rate || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, approved_rate: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Term (Months)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="6"
                        max="360"
                        value={updateForm.term_months || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, term_months: Number(e.target.value) })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Customer *</label>
                      <select
                        className="form-input"
                        required
                        value={form.customer_id}
                        onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                      >
                        <option value="">Select Customer</option>
                        {customers.map(customer => (
                          <option key={customer.id} value={customer.id}>
                            {customer.first_name} {customer.last_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Product Type *</label>
                      <select
                        className="form-input"
                        required
                        value={form.product_type}
                        onChange={(e) => setForm({ ...form, product_type: e.target.value as any })}
                      >
                        {PRODUCT_TYPE_OPTIONS.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Amount *</label>
                      <input
                        type="number"
                        className="form-input"
                        required
                        min="1000"
                        value={form.amount || ''}
                        onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Purpose *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        maxLength={200}
                        value={form.purpose}
                        onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Term (Months)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="6"
                        max="360"
                        value={form.term_months || ''}
                        onChange={(e) => setForm({ ...form, term_months: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Requested Rate (%)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        step="0.01"
                        value={form.requested_rate || ''}
                        onChange={(e) => setForm({ ...form, requested_rate: Number(e.target.value) })}
                      />
                    </div>
                  </>
                )}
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
                  {submitting ? 'Saving...' : editingLoan ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEMIModal && emiSchedule && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '80rem' }}>
            <div className="modal-header">
              <h2 className="modal-title">EMI Schedule</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowEMIModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="card">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Installment</th>
                        <th>Due Date</th>
                        <th>EMI Amount</th>
                        <th>Principal</th>
                        <th>Interest</th>
                        <th>Balance</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {emiSchedule.schedule.map((installment) => (
                        <tr key={installment.installment_number}>
                          <td>{installment.installment_number}</td>
                          <td>{new Date(installment.due_date).toLocaleDateString()}</td>
                          <td>₹{installment.emi_amount.toLocaleString('en-IN')}</td>
                          <td>₹{installment.principal.toLocaleString('en-IN')}</td>
                          <td>₹{installment.interest.toLocaleString('en-IN')}</td>
                          <td>₹{installment.outstanding_balance.toLocaleString('en-IN')}</td>
                          <td>
                            {installment.payment_status && (
                              <span className={`status-pill status-${installment.payment_status}`}>
                                {installment.payment_status}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEMIModal(false)}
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