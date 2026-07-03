import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_loan_applications, create_loan_application, get_customers } from '../api-client'
import { APPLICATION_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types'
import type { LoanApplication, LoanApplicationCreate, LoanApplicationListParams, Customer } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<LoanApplicationCreate>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    tenure_months: 12,
    purpose: '',
  });
  const [toast, setToast] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedLoanTypes, setSelectedLoanTypes] = useState<string[]>([]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    loadCustomers();
    const statusParam = searchParams.get('status');
    if (statusParam) {
      const statuses = statusParam.split(',');
      setSelectedStatuses(statuses);
      setFilters(prev => ({ ...prev, status: statuses as any }));
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCustomers = async () => {
    try {
      const data = await get_customers({ page_size: 1000 });
      setCustomers(data.data);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_loan_applications(filters);
      setApplications(data.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreateLoading(true);
      const newApplication = await create_loan_application(createForm);
      setApplications(prev => [newApplication, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        loan_type: 'personal',
        requested_amount: 0,
        tenure_months: 12,
        purpose: '',
      });
      setToast('Loan application created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    const newStatuses = checked
      ? [...selectedStatuses, status]
      : selectedStatuses.filter(s => s !== status);
    setSelectedStatuses(newStatuses);
    setFilters(prev => ({ ...prev, status: newStatuses as any }));
  };

  const handleLoanTypeChange = (type: string, checked: boolean) => {
    const newTypes = checked
      ? [...selectedLoanTypes, type]
      : selectedLoanTypes.filter(t => t !== type);
    setSelectedLoanTypes(newTypes);
    setFilters(prev => ({ ...prev, loan_type: newTypes as any }));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN');
  };

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? customer.name : 'Unknown Customer';
  };

  const columns: Column<LoanApplication>[] = [
    { key: 'application_number', header: 'Application #' },
    {
      key: 'customer_id',
      header: 'Customer',
      render: (value) => getCustomerName(value as string)
    },
    {
      key: 'loan_type',
      header: 'Type',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'requested_amount',
      header: 'Amount',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'tenure_months',
      header: 'Tenure',
      render: (value) => `${value} months`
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
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/applications/${row.id}`)}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Application
        </button>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Customer</label>
          <select
            className="form-select"
            value={filters.customer_id || ''}
            onChange={e => setFilters(prev => ({ ...prev, customer_id: e.target.value }))}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`status-${status}`}
                  checked={selectedStatuses.includes(status)}
                  onChange={e => handleStatusChange(status, e.target.checked)}
                />
                <label htmlFor={`status-${status}`}>
                  {status.replace('_', ' ').toUpperCase()}
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Loan Type</label>
          <div className="checkbox-group">
            {LOAN_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`type-${type}`}
                  checked={selectedLoanTypes.includes(type)}
                  onChange={e => handleLoanTypeChange(type, e.target.checked)}
                />
                <label htmlFor={`type-${type}`}>
                  {type.toUpperCase()}
                </label>
              </div>
            ))}
          </div>
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      {loading && <div>Loading applications...</div>}
      {error && <div style={{ color: 'var(--danger-color)' }}>Error: {error}</div>}
      {!loading && !error && (
        <DataTable
          data={applications}
          columns={columns}
          emptyMessage="No loan applications found"
        />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
              <button onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Customer *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.customer_id}
                      onChange={e => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                    >
                      <option value="">Select Customer</option>
                      {customers.map(customer => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} - {customer.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.loan_type}
                      onChange={e => setCreateForm(prev => ({ ...prev, loan_type: e.target.value as any }))}
                    >
                      {LOAN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Requested Amount *</label>
                    <input
                      className="form-input"
                      type="number"
                      required
                      min="1"
                      value={createForm.requested_amount}
                      onChange={e => setCreateForm(prev => ({ ...prev, requested_amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (Months) *</label>
                    <input
                      className="form-input"
                      type="number"
                      required
                      min="1"
                      value={createForm.tenure_months}
                      onChange={e => setCreateForm(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Purpose</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.purpose || ''}
                      onChange={e => setCreateForm(prev => ({ ...prev, purpose: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={createLoading}>
                  {createLoading ? <span className="loading-spinner"></span> : null}
                  Create Application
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