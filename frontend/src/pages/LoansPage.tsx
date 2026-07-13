import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_loans, create_loan, update_loan, submit_loan, get_customers } from '../api-client'
import { LOAN_STATUS_OPTIONS, PRODUCT_TYPE_OPTIONS } from '../types'
import type { LoanResponse, LoansListParams, LoanRequest, CustomerResponse } from '../types'

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [filters, setFilters] = useState<LoansListParams>({});
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanResponse | null>(null);
  const [form, setForm] = useState<LoanRequest>({
    customer_id: '',
    product_type: 'personal',
    requested_amount: 0,
    purpose: '',
    term_months: 12,
    employment_income: 0,
    other_income: 0,
    collateral_value: 0,
  });
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: LoansListParams = {}) => {
    setLoading(true);
    try {
      const [loansData, customersData] = await Promise.all([
        get_loans(params),
        get_customers({ page_size: 100 })
      ]);
      setLoans(loansData.loans);
      setCustomers(customersData.customers);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof LoansListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLoan) {
        const updated = await update_loan(editingLoan.id, form);
        setLoans(prev => prev.map(loan => loan.id === updated.id ? updated : loan));
        setShowEditModal(false);
        setEditingLoan(null);
        setToast('Loan updated successfully');
      } else {
        const created = await create_loan(form);
        setLoans(prev => [created, ...prev]);
        setShowCreateModal(false);
        setToast('Loan created successfully');
      }
      setForm({
        customer_id: '',
        product_type: 'personal',
        requested_amount: 0,
        purpose: '',
        term_months: 12,
        employment_income: 0,
        other_income: 0,
        collateral_value: 0,
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (loan: LoanResponse) => {
    setEditingLoan(loan);
    setForm({
      customer_id: loan.customer_id,
      product_type: loan.product_type,
      requested_amount: loan.requested_amount,
      purpose: loan.purpose,
      term_months: loan.term_months,
      employment_income: loan.employment_income,
      other_income: loan.other_income,
      collateral_value: loan.collateral_value,
    });
    setShowEditModal(true);
  };

  const handleSubmitLoan = async (id: string) => {
    setSubmitting(id);
    try {
      const updated = await submit_loan(id);
      setLoans(prev => prev.map(loan => loan.id === updated.id ? updated : loan));
      setToast('Loan submitted for review');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan Number' },
    { key: 'customer_name', header: 'Customer' },
    { 
      key: 'product_type', 
      header: 'Product Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { 
      key: 'requested_amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ').toUpperCase()}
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
          <button className="btn btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          {row.status === 'draft' && (
            <button 
              className="btn btn-primary" 
              onClick={() => handleSubmitLoan(row.id)}
              disabled={submitting === row.id}
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate(`/loans/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Loan
        </button>
      </div>

      <div className="filters">
        <select 
          className="select" 
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {LOAN_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ').toUpperCase()}
            </option>
          ))}
        </select>
        <select 
          className="select" 
          value={filters.product_type || ''}
          onChange={(e) => handleFilterChange('product_type', e.target.value)}
        >
          <option value="">All Product Types</option>
          {PRODUCT_TYPE_OPTIONS.map(type => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>
        <input 
          type="text" 
          className="input" 
          placeholder="Search loans..."
          value={filters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={loans} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setEditingLoan(null);
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingLoan ? 'Edit Loan' : 'Create New Loan'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.customer_id}
                  onChange={(e) => setForm(prev => ({ ...prev, customer_id: e.target.value }))}
                >
                  <option value="">Select Customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.full_name}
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
                  onChange={(e) => setForm(prev => ({ ...prev, product_type: e.target.value as any }))}
                >
                  {PRODUCT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Requested Amount *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  required
                  min="1000"
                  value={form.requested_amount}
                  onChange={(e) => setForm(prev => ({ ...prev, requested_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Term (Months) *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  required
                  min="6"
                  max="360"
                  value={form.term_months}
                  onChange={(e) => setForm(prev => ({ ...prev, term_months: Number(e.target.value) }))}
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
                  onChange={(e) => setForm(prev => ({ ...prev, purpose: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Income</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.employment_income}
                  onChange={(e) => setForm(prev => ({ ...prev, employment_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Other Income</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.other_income}
                  onChange={(e) => setForm(prev => ({ ...prev, other_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.collateral_value}
                  onChange={(e) => setForm(prev => ({ ...prev, collateral_value: Number(e.target.value) }))}
                />
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setEditingLoan(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingLoan ? 'Update' : 'Create'} Loan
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