import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_applications, create_application, update_application, approve_application, reject_application, get_customers } from '../api-client';
import type { ApplicationResponse, ApplicationRequest, ApplicationListParams, CustomerResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRODUCT_TYPE_OPTIONS } from '../types';

function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApplication, setEditingApplication] = useState<ApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<ApplicationRequest>({
    customer_id: '',
    product_type: 'personal',
    loan_amount: 1000
  });
  const [editForm, setEditForm] = useState<ApplicationRequest | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const status = searchParams.get('status');
    if (status && APPLICATION_STATUS_OPTIONS.includes(status as any)) {
      setFilters(prev => ({ ...prev, status: status as any }));
    }
  }, [searchParams]);

  const loadData = async (params: ApplicationListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const [appsResponse, customersResponse] = await Promise.all([
        get_applications(params),
        get_customers({ page_size: 1000 })
      ]);
      setApplications(appsResponse.applications);
      setCustomers(customersResponse.customers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newApp = await create_application(createForm);
      setApplications(prev => [newApp, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        product_type: 'personal',
        loan_amount: 1000
      });
      setToast('Application created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApplication || !editForm) return;
    try {
      const updated = await update_application(editingApplication.id, editForm);
      setApplications(prev => prev.map(app => app.id === updated.id ? updated : app));
      setShowEditModal(false);
      setEditingApplication(null);
      setEditForm(null);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleApprove = async (id: string) => {
    const notes = window.prompt('Enter approval notes:');
    if (!notes) return;
    
    setActionLoading(id);
    try {
      const updated = await approve_application(id, notes);
      setApplications(prev => prev.map(app => app.id === updated.id ? updated : app));
      setToast('Application approved');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Enter rejection reason:');
    if (!reason) return;
    
    setActionLoading(id);
    try {
      const updated = await reject_application(id, reason);
      setApplications(prev => prev.map(app => app.id === updated.id ? updated : app));
      setToast('Application rejected');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (application: ApplicationResponse) => {
    setEditingApplication(application);
    setEditForm({
      customer_id: application.customer_id,
      product_type: application.product_type,
      loan_amount: application.loan_amount,
      loan_purpose: application.loan_purpose,
      employment_income: application.employment_income,
      credit_score: application.credit_score
    });
    setShowEditModal(true);
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'product_type', header: 'Product Type' },
    { 
      key: 'loan_amount', 
      header: 'Loan Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'risk_score', header: 'Risk Score' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-outline" onClick={() => navigate(`/applications/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-outline" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'submitted' && (
            <>
              <button 
                className="btn btn-sm btn-success" 
                onClick={() => handleApprove(row.id)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Processing...' : 'Approve'}
              </button>
              <button 
                className="btn btn-sm btn-error" 
                onClick={() => handleReject(row.id)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Processing...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => loadData(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Application
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Product Type</label>
          <select
            className="filter-input"
            value={filters.product_type || ''}
            onChange={(e) => handleFilterChange('product_type', e.target.value)}
          >
            <option value="">All</option>
            {PRODUCT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Name</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by customer name"
            value={filters.customer_name || ''}
            onChange={(e) => handleFilterChange('customer_name', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        emptyMessage="No applications found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Customer <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={createForm.customer_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                    required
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
                  <label className="form-label">
                    Product Type <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={createForm.product_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, product_type: e.target.value as any }))}
                    required
                  >
                    {PRODUCT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Loan Amount <span className="form-required">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    min="1000"
                    max="10000000"
                    value={createForm.loan_amount}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={200}
                    value={createForm.loan_purpose || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, loan_purpose: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Income</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={createForm.employment_income || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, employment_income: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Score</label>
                  <input
                    type="number"
                    className="form-input"
                    min="300"
                    max="850"
                    value={createForm.credit_score || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, credit_score: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Customer <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={editForm.customer_id}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, customer_id: e.target.value }) : null)}
                    required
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
                  <label className="form-label">
                    Product Type <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={editForm.product_type}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, product_type: e.target.value as any }) : null)}
                    required
                  >
                    {PRODUCT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Loan Amount <span className="form-required">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    min="1000"
                    max="10000000"
                    value={editForm.loan_amount}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, loan_amount: Number(e.target.value) }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={200}
                    value={editForm.loan_purpose || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, loan_purpose: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Income</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.employment_income || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, employment_income: Number(e.target.value) }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Score</label>
                  <input
                    type="number"
                    className="form-input"
                    min="300"
                    max="850"
                    value={editForm.credit_score || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, credit_score: Number(e.target.value) }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ApplicationsPage;