import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { LoanOfficerResponse, LoanOfficersListParams, CreateLoanOfficerInput } from '../types';
import { OFFICER_STATUS_OPTIONS, TIER_LEVEL_OPTIONS, LOAN_TYPE_OPTIONS } from '../types';
import { get_loan_officers, create_loan_officer, update_loan_officer } from '../api-client';

const LoanOfficersPage = () => {
  const [officers, setOfficers] = useState<LoanOfficerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanOfficersListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<LoanOfficerResponse | null>(null);
  const [form, setForm] = useState<CreateLoanOfficerInput>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    tier_level: 1,
    max_loan_amount: 0,
    specializations: [],
    license_number: '',
  });

  const loadOfficers = async (params: LoanOfficersListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_loan_officers(params);
      setOfficers(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof LoanOfficersListParams, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreate = async () => {
    try {
      const newOfficer = await create_loan_officer(form);
      setOfficers(prev => [newOfficer, ...prev]);
      setShowCreateModal(false);
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        tier_level: 1,
        max_loan_amount: 0,
        specializations: [],
        license_number: '',
      });
      setToast('Loan officer created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = (officer: LoanOfficerResponse) => {
    setEditingOfficer(officer);
    setForm({
      first_name: officer.first_name,
      last_name: officer.last_name,
      email: officer.email,
      phone: officer.phone || '',
      tier_level: officer.tier_level,
      max_loan_amount: officer.max_loan_amount || 0,
      specializations: officer.specializations || [],
      license_number: officer.license_number || '',
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingOfficer) return;
    try {
      const updated = await update_loan_officer(editingOfficer.id, form);
      setOfficers(prev => prev.map(o => o.id === updated.id ? updated : o));
      setShowEditModal(false);
      setEditingOfficer(null);
      setToast('Loan officer updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSpecializationChange = (specialization: string, checked: boolean) => {
    setForm(prev => ({
      ...prev,
      specializations: checked
        ? [...(prev.specializations || []), specialization as any]
        : (prev.specializations || []).filter(s => s !== specialization)
    }));
  };

  const columns: Column<LoanOfficerResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'tier_level',
      header: 'Tier Level',
      render: (value) => `Tier ${value}`,
    },
    { key: 'active_cases', header: 'Active Cases' },
    {
      key: 'total_approved',
      header: 'Total Approved',
      render: (value) => `$${Number(value).toLocaleString()}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Officers</h1>
        <p className="page-subtitle">Manage loan officer profiles and assignments</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card filters-card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Officer
          </button>
        </div>
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {OFFICER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tier Level</label>
              <select
                className="form-select"
                value={filters.tier_level || ''}
                onChange={(e) => handleFilterChange('tier_level', Number(e.target.value))}
              >
                <option value="">All Tiers</option>
                {TIER_LEVEL_OPTIONS.map(tier => (
                  <option key={tier} value={tier}>Tier {tier}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={officers}
        columns={columns}
        loading={loading}
        emptyMessage="No loan officers found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New Loan Officer</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier Level *</label>
                <select
                  className="form-select"
                  value={form.tier_level}
                  onChange={(e) => setForm(prev => ({ ...prev, tier_level: Number(e.target.value) }))}
                  required
                >
                  {TIER_LEVEL_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>Tier {tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Max Loan Amount</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.max_loan_amount}
                  onChange={(e) => setForm(prev => ({ ...prev, max_loan_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Specializations</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={form.specializations?.includes(type) || false}
                        onChange={(e) => handleSpecializationChange(type, e.target.checked)}
                      />
                      {type}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">License Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.license_number}
                  onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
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
                Create Officer
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Loan Officer</h2>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier Level *</label>
                <select
                  className="form-select"
                  value={form.tier_level}
                  onChange={(e) => setForm(prev => ({ ...prev, tier_level: Number(e.target.value) }))}
                  required
                >
                  {TIER_LEVEL_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>Tier {tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Max Loan Amount</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.max_loan_amount}
                  onChange={(e) => setForm(prev => ({ ...prev, max_loan_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Specializations</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={form.specializations?.includes(type) || false}
                        onChange={(e) => handleSpecializationChange(type, e.target.checked)}
                      />
                      {type}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">License Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.license_number}
                  onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUpdate}
              >
                Update Officer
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

export default LoanOfficersPage;