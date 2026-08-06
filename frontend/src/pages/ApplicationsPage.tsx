import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, ApplicationsListParams, CreateApplicationInput, BorrowerResponse, LoanOfficerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import { get_applications, create_application, update_application_status, get_borrowers, get_loan_officers } from '../api-client';

const ApplicationsPage = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [borrowers, setBorrowers] = useState<BorrowerResponse[]>([]);
  const [officers, setOfficers] = useState<LoanOfficerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationsListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<CreateApplicationInput>({
    borrower_id: '',
    loan_type: 'personal',
    amount: 1000,
    term_months: 12,
    purpose: '',
  });

  const loadApplications = async (params: ApplicationsListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_applications(params);
      setApplications(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadBorrowers = async () => {
    try {
      const response = await get_borrowers({ page_size: 1000 });
      setBorrowers(response.data);
    } catch (err) {
      console.error('Failed to load borrowers:', err);
    }
  };

  const loadOfficers = async () => {
    try {
      const response = await get_loan_officers({ page_size: 1000 });
      setOfficers(response.data);
    } catch (err) {
      console.error('Failed to load officers:', err);
    }
  };

  useEffect(() => {
    loadApplications(filters);
  }, [filters]);

  useEffect(() => {
    loadBorrowers();
    loadOfficers();
  }, []);

  const handleFilterChange = (key: keyof ApplicationsListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreate = async () => {
    try {
      const newApplication = await create_application(form);
      setApplications(prev => [newApplication, ...prev]);
      setShowCreateModal(false);
      setForm({
        borrower_id: '',
        loan_type: 'personal',
        amount: 1000,
        term_months: 12,
        purpose: '',
      });
      setToast('Application created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const updated = await update_application_status(id, { status: status as any });
      setApplications(prev => prev.map(app => app.id === id ? updated : app));
      setToast('Status updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const getBorrowerName = (borrowerId: string) => {
    const borrower = borrowers.find(b => b.id === borrowerId);
    return borrower ? `${borrower.first_name} ${borrower.last_name}` : 'Unknown';
  };

  const getOfficerName = (officerId: string | null) => {
    if (!officerId) return 'Unassigned';
    const officer = officers.find(o => o.id === officerId);
    return officer ? `${officer.first_name} ${officer.last_name}` : 'Unknown';
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    {
      key: 'borrower_id',
      header: 'Borrower Name',
      render: (value) => getBorrowerName(String(value)),
    },
    {
      key: 'loan_type',
      header: 'Loan Type',
      render: (value) => String(value).replace('_', ' '),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`,
    },
    { key: 'term_months', header: 'Term (Months)' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className="form-select"
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
        >
          {APPLICATION_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'assigned_officer_id',
      header: 'Assigned Officer',
      render: (value) => getOfficerName(String(value)),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/applications/${row.id}`)}
          >
            View Details
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <p className="page-subtitle">Manage loan applications and review queue</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card filters-card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Application
          </button>
        </div>
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Loan Type</label>
              <select
                className="form-select"
                value={filters.loan_type || ''}
                onChange={(e) => handleFilterChange('loan_type', e.target.value)}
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
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {APPLICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Loan Officer</label>
              <select
                className="form-select"
                value={filters.officer_id || ''}
                onChange={(e) => handleFilterChange('officer_id', e.target.value)}
              >
                <option value="">All Officers</option>
                {officers.map(officer => (
                  <option key={officer.id} value={officer.id}>
                    {officer.first_name} {officer.last_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        emptyMessage="No applications found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New Application</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Borrower *</label>
                <select
                  className="form-select"
                  value={form.borrower_id}
                  onChange={(e) => setForm(prev => ({ ...prev, borrower_id: e.target.value }))}
                  required
                >
                  <option value="">Select Borrower</option>
                  {borrowers.map(borrower => (
                    <option key={borrower.id} value={borrower.id}>
                      {borrower.first_name} {borrower.last_name} - {borrower.email}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Loan Type *</label>
                <select
                  className="form-select"
                  value={form.loan_type}
                  onChange={(e) => setForm(prev => ({ ...prev, loan_type: e.target.value as any }))}
                  required
                >
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.amount}
                  onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  min="1000"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Term (Months) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.term_months}
                  onChange={(e) => setForm(prev => ({ ...prev, term_months: Number(e.target.value) }))}
                  min="12"
                  max="360"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose *</label>
                <textarea
                  className="form-textarea"
                  value={form.purpose}
                  onChange={(e) => setForm(prev => ({ ...prev, purpose: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
              >
                Create Application
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
};

export default ApplicationsPage;