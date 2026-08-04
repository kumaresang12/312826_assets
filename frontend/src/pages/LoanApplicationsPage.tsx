import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_loan_applications, create_loan_application, update_loan_application, get_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationRequest, LoanApplicationListParams, LoanType, ApplicationStatus, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';

export default function LoanApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    purpose: '',
    tenure_months: 12,
    monthly_income: null,
    existing_emi: null,
    collateral_details: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<LoanApplicationListParams>({
    search: searchParams.get('search') || '',
    loan_type: (searchParams.get('loan_type') as LoanType) || undefined,
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
  });

  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: LoanApplicationListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_loan_applications(params);
      setApplications(data.applications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await get_customers({ page_size: 100 });
      setCustomers(data.customers);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadCustomers();
  }, [filters]);

  const updateFilters = (newFilters: Partial<LoanApplicationListParams>) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);

    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      updateFilters({ search: value });
    }, 300));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await update_loan_application(editingId, form);
        setApplications(applications.map(a => a.id === editingId ? updated : a));
        setToast('Application updated successfully');
      } else {
        const created = await create_loan_application(form);
        setApplications([created, ...applications]);
        setToast('Application created successfully');
      }
      setShowModal(false);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      customer_id: '',
      loan_type: 'personal',
      requested_amount: 0,
      purpose: '',
      tenure_months: 12,
      monthly_income: null,
      existing_emi: null,
      collateral_details: null,
    });
    setEditingId(null);
  };

  const handleEdit = (application: LoanApplicationResponse) => {
    setForm({
      customer_id: application.customer_id,
      loan_type: application.loan_type,
      requested_amount: application.requested_amount,
      purpose: application.purpose,
      tenure_months: application.tenure_months,
      monthly_income: application.monthly_income,
      existing_emi: application.existing_emi,
      collateral_details: application.collateral_details,
    });
    setEditingId(application.id);
    setShowModal(true);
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

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN');
  };

  const columns = [
    { key: 'application_number' as keyof LoanApplicationResponse, header: 'Application No.' },
    { key: 'customer_name' as keyof LoanApplicationResponse, header: 'Customer' },
    {
      key: 'loan_type' as keyof LoanApplicationResponse,
      header: 'Loan Type',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => (
        <span className="pill pill-verified">{String(value)}</span>
      ),
    },
    {
      key: 'requested_amount' as keyof LoanApplicationResponse,
      header: 'Amount',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => formatCurrency(value as number),
    },
    {
      key: 'status' as keyof LoanApplicationResponse,
      header: 'Status',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      ),
    },
    {
      key: 'created_at' as keyof LoanApplicationResponse,
      header: 'Created',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => formatDate(String(value)),
    },
    {
      key: 'id' as keyof LoanApplicationResponse,
      header: 'Actions',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse], row: LoanApplicationResponse) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/applications/${row.id}`)}>
            View Details
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Application
        </button>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button style={{ float: 'right', background: 'none', border: 'none' }} onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application List</h2>
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
        </div>

        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search applications..."
                defaultValue={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Loan Type</label>
              <select
                className="select"
                value={filters.loan_type || ''}
                onChange={(e) => updateFilters({ loan_type: e.target.value as LoanType || undefined })}
              >
                <option value="">All</option>
                {LOAN_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => updateFilters({ status: e.target.value as ApplicationStatus || undefined })}
              >
                <option value="">All</option>
                {APPLICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">Error: {error}</div>}

          <DataTable
            data={applications}
            columns={columns}
            loading={loading}
            emptyMessage="No applications found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? 'Edit Application' : 'New Application'}</h3>
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-select"
                    value={form.customer_id}
                    onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Type *</label>
                  <select
                    className="form-select"
                    value={form.loan_type}
                    onChange={(e) => setForm({ ...form, loan_type: e.target.value as LoanType })}
                    required
                  >
                    {LOAN_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Requested Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.requested_amount}
                    onChange={(e) => setForm({ ...form, requested_amount: Number(e.target.value) })}
                    required
                    min="1000"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    className="form-textarea"
                    value={form.purpose}
                    onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.tenure_months}
                    onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })}
                    required
                    min="1"
                    max="360"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Monthly Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.monthly_income || ''}
                    onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Existing EMI</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.existing_emi || ''}
                    onChange={(e) => setForm({ ...form, existing_emi: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Collateral Details</label>
                  <textarea
                    className="form-textarea"
                    value={form.collateral_details || ''}
                    onChange={(e) => setForm({ ...form, collateral_details: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}