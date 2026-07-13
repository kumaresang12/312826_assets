import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  PolicyResponse, 
  PolicyRequest, 
  PolicyListParams,
  POLICY_TYPE_OPTIONS,
  POLICY_STATUS_OPTIONS,
  PolicyType,
  PolicyStatus
} from '../types';
import { get_policies, create_policy } from '../api-client';

function PoliciesPage() {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<PolicyResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState<PolicyListParams>({
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<PolicyRequest>({
    policy_type: 'health',
    holder_name: '',
    holder_email: '',
    holder_phone: '',
    effective_date: '',
    expiration_date: '',
    premium_amount: 0,
    deductible: 0
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_policies(filters);
      setPolicies(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPolicy = await create_policy(form);
      setPolicies(prev => [newPolicy, ...prev]);
      setShowCreateModal(false);
      setForm({
        policy_type: 'health',
        holder_name: '',
        holder_email: '',
        holder_phone: '',
        effective_date: '',
        expiration_date: '',
        premium_amount: 0,
        deductible: 0
      });
      setToast('Policy created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US');
  };

  const getStatusClassName = (status: string) => {
    return `status-pill status-${status}`;
  };

  const columns: Column<PolicyResponse>[] = [
    {
      key: 'policy_number',
      header: 'Policy Number',
      render: (value, row) => (
        <button 
          className="link" 
          onClick={() => navigate(`/policies/${row.id}`)}
        >
          {String(value)}
        </button>
      )
    },
    { key: 'holder_name', header: 'Holder Name' },
    { 
      key: 'policy_type', 
      header: 'Type',
      render: (value) => <span className="capitalize">{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={getStatusClassName(String(value))}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'premium_amount',
      header: 'Premium',
      render: (value) => (
        <span className="currency">{formatCurrency(value as number)}</span>
      )
    },
    {
      key: 'effective_date',
      header: 'Effective Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'expiration_date',
      header: 'Expiration Date',
      render: (value) => value ? formatDate(String(value)) : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/policies/${row.id}`)}
        >
          Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policy Management</h1>
        <p className="page-subtitle">Manage insurance policies</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Policies</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Policy
          </button>
        </div>

        <div className="card-content">
          {error && (
            <div className="error-message">{error}</div>
          )}

          <div className="filters-section">
            <div className="filter-group">
              <label className="filter-label">Type</label>
              <select
                className="select"
                value={filters.policy_type || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  policy_type: e.target.value ? e.target.value as PolicyType : undefined,
                  page: 1
                }))}
              >
                <option value="">All</option>
                {POLICY_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value ? e.target.value as PolicyStatus : undefined,
                  page: 1
                }))}
              >
                <option value="">All</option>
                {POLICY_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Holder Name</label>
              <input
                type="text"
                className="input"
                value={filters.holder_name || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  holder_name: e.target.value || undefined,
                  page: 1
                }))}
                placeholder="Search holder..."
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Policy Number</label>
              <input
                type="text"
                className="input"
                value={filters.policy_number || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  policy_number: e.target.value || undefined,
                  page: 1
                }))}
                placeholder="Search policy..."
              />
            </div>

            <button 
              className="btn btn-secondary"
              onClick={() => setFilters({ page: 1, page_size: 20 })}
            >
              Clear Filters
            </button>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              Loading policies...
            </div>
          ) : (
            <DataTable
              data={policies}
              columns={columns}
              emptyMessage="No policies found"
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Policy</h3>
              <button 
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreatePolicy}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Policy Type *</label>
                  <div className="radio-group">
                    {POLICY_TYPE_OPTIONS.map(type => (
                      <div key={type} className="radio-item">
                        <input
                          type="radio"
                          id={`policy-type-${type}`}
                          name="policy_type"
                          value={type}
                          checked={form.policy_type === type}
                          onChange={(e) => setForm(prev => ({ 
                            ...prev, 
                            policy_type: e.target.value as PolicyType
                          }))}
                          className="radio-input"
                        />
                        <label htmlFor={`policy-type-${type}`}>{type}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Holder Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.holder_name}
                    onChange={(e) => setForm(prev => ({ ...prev, holder_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.holder_email}
                    onChange={(e) => setForm(prev => ({ ...prev, holder_email: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.holder_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, holder_phone: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Effective Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.effective_date}
                    onChange={(e) => setForm(prev => ({ ...prev, effective_date: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Expiration Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.expiration_date}
                    onChange={(e) => setForm(prev => ({ ...prev, expiration_date: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Premium Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={form.premium_amount}
                    onChange={(e) => setForm(prev => ({ ...prev, premium_amount: Number(e.target.value) }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Deductible</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={form.deductible}
                    onChange={(e) => setForm(prev => ({ ...prev, deductible: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  );
}

export default PoliciesPage;