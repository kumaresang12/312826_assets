import { useState, useEffect } from 'react';
import { get_loan_applications, create_loan_application } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationListParams, LoanApplicationCreateRequest } from '../types';
import { LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function LoanApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LoanApplicationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<LoanApplicationCreateRequest>({
    customer_id: '',
    loan_type: 'PERSONAL',
    amount: 0,
    purpose: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, [filters]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const response = await get_loan_applications(filters);
      setApplications(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateApplication = async () => {
    try {
      const newApplication = await create_loan_application(form);
      setApplications([newApplication, ...applications]);
      setShowCreateModal(false);
      setForm({
        customer_id: '',
        loan_type: 'PERSONAL',
        amount: 0,
        purpose: ''
      });
      setToast('Application submitted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'id', header: 'Application ID', render: (value) => String(value).slice(0, 8) },
    {
      key: 'loan_type',
      header: 'Loan Type',
      render: (value) => (
        <span className={`loan-type-${String(value).toLowerCase()} status-pill`}>
          {String(value)}
        </span>
      )
    },
    { key: 'amount', header: 'Amount', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'purpose', header: 'Purpose' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <p className="page-subtitle">Manage your loan applications</p>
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
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            New Application
          </button>
        </div>
      </div>

      <DataTable data={applications} columns={columns} loading={loading} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Customer ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.customer_id}
                  onChange={(e) => setForm({...form, customer_id: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group full-width">
                  <label className="form-label">Loan Type</label>
                  <select
                    className="form-select"
                    value={form.loan_type}
                    onChange={(e) => setForm({...form, loan_type: e.target.value as any})}
                  >
                    {LOAN_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.amount}
                    onChange={(e) => setForm({...form, amount: Number(e.target.value)})}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea
                  className="form-textarea"
                  value={form.purpose}
                  onChange={(e) => setForm({...form, purpose: e.target.value})}
                  required
                />
              </div>
              {form.loan_type === 'HOME' && (
                <div className="form-row">
                  <div className="form-group full-width">
                    <label className="form-label">Property Value</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.property_value || ''}
                      onChange={(e) => setForm({...form, property_value: Number(e.target.value)})}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Property Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.property_address || ''}
                      onChange={(e) => setForm({...form, property_address: e.target.value})}
                    />
                  </div>
                </div>
              )}
              {form.loan_type === 'AUTO' && (
                <div className="form-row">
                  <div className="form-group full-width">
                    <label className="form-label">Vehicle Make</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.vehicle_make || ''}
                      onChange={(e) => setForm({...form, vehicle_make: e.target.value})}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Vehicle Model</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.vehicle_model || ''}
                      onChange={(e) => setForm({...form, vehicle_model: e.target.value})}
                    />
                  </div>
                </div>
              )}
              {form.loan_type === 'SME' && (
                <div className="form-row">
                  <div className="form-group full-width">
                    <label className="form-label">Business Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.business_name || ''}
                      onChange={(e) => setForm({...form, business_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Business Type</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.business_type || ''}
                      onChange={(e) => setForm({...form, business_type: e.target.value})}
                    />
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary" onClick={handleCreateApplication}>
                  Submit Application
                </button>
                <button className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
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