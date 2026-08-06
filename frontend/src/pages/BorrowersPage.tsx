import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { BorrowerResponse, BorrowersListParams, CreateBorrowerInput } from '../types';
import { BORROWER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
import { get_borrowers, create_borrower, update_borrower } from '../api-client';

const BorrowersPage = () => {
  const navigate = useNavigate();
  const [borrowers, setBorrowers] = useState<BorrowerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BorrowersListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBorrower, setEditingBorrower] = useState<BorrowerResponse | null>(null);
  const [form, setForm] = useState<CreateBorrowerInput>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    ssn: '',
    date_of_birth: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    annual_income: 0,
    employment_status: 'employed',
    employer_name: '',
    job_title: '',
    years_employed: 0,
  });

  const loadBorrowers = async (params: BorrowersListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_borrowers(params);
      setBorrowers(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBorrowers(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof BorrowersListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreate = async () => {
    try {
      const newBorrower = await create_borrower(form);
      setBorrowers(prev => [newBorrower, ...prev]);
      setShowCreateModal(false);
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        ssn: '',
        date_of_birth: '',
        address: '',
        city: '',
        state: '',
        zip_code: '',
        annual_income: 0,
        employment_status: 'employed',
        employer_name: '',
        job_title: '',
        years_employed: 0,
      });
      setToast('Borrower created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = (borrower: BorrowerResponse) => {
    setEditingBorrower(borrower);
    setForm({
      first_name: borrower.first_name,
      last_name: borrower.last_name,
      email: borrower.email,
      phone: borrower.phone,
      ssn: borrower.ssn,
      date_of_birth: borrower.date_of_birth,
      address: borrower.address || '',
      city: borrower.city || '',
      state: borrower.state || '',
      zip_code: borrower.zip_code || '',
      annual_income: borrower.annual_income || 0,
      employment_status: borrower.employment_status || 'employed',
      employer_name: borrower.employer_name || '',
      job_title: borrower.job_title || '',
      years_employed: borrower.years_employed || 0,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingBorrower) return;
    try {
      const updated = await update_borrower(editingBorrower.id, form);
      setBorrowers(prev => prev.map(b => b.id === updated.id ? updated : b));
      setShowEditModal(false);
      setEditingBorrower(null);
      setToast('Borrower updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const columns: Column<BorrowerResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'employment_status',
      header: 'Employment Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'annual_income',
      header: 'Annual Income',
      render: (value) => value ? `$${Number(value).toLocaleString()}` : '',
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
            onClick={() => navigate(`/borrowers/${row.id}`)}
          >
            View Profile
          </button>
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
        <h1 className="page-title">Borrowers</h1>
        <p className="page-subtitle">Manage borrower information and profiles</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card filters-card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Borrower
          </button>
        </div>
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or email"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {BORROWER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={borrowers}
        columns={columns}
        loading={loading}
        emptyMessage="No borrowers found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New Borrower</h2>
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
                <label className="form-label">Phone *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">SSN *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.ssn}
                  onChange={(e) => setForm(prev => ({ ...prev, ssn: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth}
                  onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Status</label>
                <select
                  className="form-select"
                  value={form.employment_status}
                  onChange={(e) => setForm(prev => ({ ...prev, employment_status: e.target.value as any }))}
                >
                  {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.annual_income}
                  onChange={(e) => setForm(prev => ({ ...prev, annual_income: Number(e.target.value) }))}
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
                Create Borrower
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Borrower</h2>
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
                <label className="form-label">Phone *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Status</label>
                <select
                  className="form-select"
                  value={form.employment_status}
                  onChange={(e) => setForm(prev => ({ ...prev, employment_status: e.target.value as any }))}
                >
                  {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.annual_income}
                  onChange={(e) => setForm(prev => ({ ...prev, annual_income: Number(e.target.value) }))}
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
                Update Borrower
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

export default BorrowersPage;