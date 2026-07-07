import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_loan_applications, 
  create_loan_application, 
  update_loan_application 
} from '../api-client';
import type { 
  LoanApplicationResponse, 
  LoanApplicationRequest, 
  LoanApplicationListParams 
} from '../types';
import { 
  EMPLOYMENT_TYPE_OPTIONS, 
  PURPOSE_OPTIONS 
} from '../types';

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApplication, setEditingApplication] = useState<LoanApplicationResponse | null>(null);
  const [formData, setFormData] = useState<LoanApplicationRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    pan_number: '',
    aadhaar_number: '',
    monthly_income: 0,
    employment_type: 'SALARIED',
    loan_amount: 10000,
    tenure_months: 12
  });

  const loadApplications = async (params: LoanApplicationListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_loan_applications(params);
      setApplications(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof LoanApplicationListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newApp = await create_loan_application(formData);
      setApplications(prev => [newApp, ...prev]);
      setShowCreateModal(false);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        pan_number: '',
        aadhaar_number: '',
        monthly_income: 0,
        employment_type: 'SALARIED',
        loan_amount: 10000,
        tenure_months: 12
      });
      setToast('Application created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApplication) return;
    try {
      const updated = await update_loan_application(editingApplication.id, formData);
      setApplications(prev => prev.map(app => 
        app.id === updated.id ? updated : app
      ));
      setShowEditModal(false);
      setEditingApplication(null);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (application: LoanApplicationResponse) => {
    setEditingApplication(application);
    setFormData({
      first_name: application.first_name,
      last_name: application.last_name,
      email: application.email,
      phone: application.phone,
      pan_number: application.pan_number || '',
      aadhaar_number: application.aadhaar_number || '',
      date_of_birth: application.date_of_birth,
      monthly_income: application.monthly_income || 0,
      employment_type: application.employment_type || 'SALARIED',
      company_name: application.company_name,
      work_experience_years: application.work_experience_years,
      loan_amount: application.loan_amount,
      tenure_months: application.tenure_months,
      purpose: application.purpose
    });
    setShowEditModal(true);
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-IN');

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status.toLowerCase().replace('_', '-')}`}>
      {status}
    </span>
  );

  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { 
      key: 'first_name', 
      header: 'Customer Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { 
      key: 'loan_amount', 
      header: 'Loan Amount',
      render: (value) => formatCurrency(value as number)
    },
    { key: 'tenure_months', header: 'Tenure (months)' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as string)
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
        <div className="actions">
          <button 
            className="action-btn btn-primary"
            onClick={() => navigate(`/applications/${row.id}`)}
          >
            View
          </button>
          <button 
            className="action-btn btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="refresh-btn"
            onClick={() => loadApplications(filters)}
            title="Refresh"
          >
            ↻
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Application
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="DISBURSED">Disbursed</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Name, email, or phone"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No applications found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAN Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.pan_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, pan_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aadhaar Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.aadhaar_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, aadhaar_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.date_of_birth || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, date_of_birth: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Income *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={formData.monthly_income}
                      onChange={(e) => setFormData(prev => ({ ...prev, monthly_income: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.employment_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, employment_type: e.target.value as any }))}
                    >
                      {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.company_name || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, company_name: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Work Experience (years)</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={formData.work_experience_years || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, work_experience_years: Number(e.target.value) || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="10000"
                      max="5000000"
                      value={formData.loan_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (months) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="6"
                      max="60"
                      value={formData.tenure_months}
                      onChange={(e) => setFormData(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purpose</label>
                    <select
                      className="form-select"
                      value={formData.purpose || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value ? e.target.value as typeof PURPOSE_OPTIONS[number] : undefined }))}
                    >
                      <option value="">Select purpose</option>
                      {PURPOSE_OPTIONS.map(purpose => (
                        <option key={purpose} value={purpose}>{purpose}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingApplication && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="10000"
                      max="5000000"
                      value={formData.loan_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (months) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="6"
                      max="60"
                      value={formData.tenure_months}
                      onChange={(e) => setFormData(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Application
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