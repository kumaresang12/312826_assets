import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  ClaimResponse, 
  ClaimRequest, 
  ClaimListParams, 
  PolicyResponse,
  CLAIM_STATUS_OPTIONS,
  CLAIM_TYPE_OPTIONS,
  ClaimStatus,
  ClaimType
} from '../types';
import { get_claims, create_claim, process_claim, get_policies } from '../api-client';

function ClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [policies, setPolicies] = useState<PolicyResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<ClaimRequest>({
    policy_id: '',
    claim_type: 'health',
    claimant_name: '',
    claimant_email: '',
    claimant_phone: '',
    claim_amount: 0,
    incident_date: '',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadPolicies();
  }, []);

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
      const response = await get_claims(filters);
      setClaims(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPolicies = async () => {
    try {
      const response = await get_policies({ page_size: 100 });
      setPolicies(response.items);
    } catch (err) {
      console.error('Failed to load policies:', err);
    }
  };

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClaim = await create_claim(form);
      setClaims(prev => [newClaim, ...prev]);
      setShowCreateModal(false);
      setForm({
        policy_id: '',
        claim_type: 'health',
        claimant_name: '',
        claimant_email: '',
        claimant_phone: '',
        claim_amount: 0,
        incident_date: '',
        description: ''
      });
      setToast('Claim created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleProcessClaim = async (id: string) => {
    setProcessing(id);
    try {
      const updatedClaim = await process_claim(id);
      setClaims(prev => prev.map(c => c.id === id ? updatedClaim : c));
      setToast('Claim processed successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessing(null);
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

  const getComplexityClassName = (score: number) => {
    if (score <= 24) return 'complexity-score complexity-low';
    if (score <= 74) return 'complexity-score complexity-medium';
    return 'complexity-score complexity-high';
  };

  const columns: Column<ClaimResponse>[] = [
    {
      key: 'claim_number',
      header: 'Claim Number',
      render: (value, row) => (
        <button 
          className="link" 
          onClick={() => navigate(`/claims/${row.id}`)}
        >
          {String(value)}
        </button>
      )
    },
    { key: 'claimant_name', header: 'Claimant' },
    { key: 'policy_number', header: 'Policy Number' },
    { 
      key: 'claim_type', 
      header: 'Type',
      render: (value) => <span className="capitalize">{String(value)}</span>
    },
    {
      key: 'claim_amount',
      header: 'Amount',
      render: (value) => (
        <span className="currency">{formatCurrency(value as number)}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={getStatusClassName(String(value))}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'complexity_score',
      header: 'Complexity',
      render: (value) => (
        <span className={getComplexityClassName(value as number)}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'incident_date',
      header: 'Incident Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => navigate(`/claims/${row.id}`)}
          >
            Details
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleProcessClaim(String(value))}
            disabled={processing === String(value) || row.status === 'approved' || row.status === 'rejected'}
          >
            {processing === String(value) ? 'Processing...' : 'Process'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims Management</h1>
        <p className="page-subtitle">Manage and process insurance claims</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Claims</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Claim
          </button>
        </div>

        <div className="card-content">
          {error && (
            <div className="error-message">{error}</div>
          )}

          <div className="filters-section">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value ? e.target.value as ClaimStatus : undefined,
                  page: 1
                }))}
              >
                <option value="">All</option>
                {CLAIM_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Type</label>
              <select
                className="select"
                value={filters.claim_type || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  claim_type: e.target.value ? e.target.value as ClaimType : undefined,
                  page: 1
                }))}
              >
                <option value="">All</option>
                {CLAIM_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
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

            <div className="filter-group">
              <label className="filter-label">Claimant</label>
              <input
                type="text"
                className="input"
                value={filters.claimant_name || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  claimant_name: e.target.value || undefined,
                  page: 1
                }))}
                placeholder="Search claimant..."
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
              Loading claims...
            </div>
          ) : (
            <DataTable
              data={claims}
              columns={columns}
              emptyMessage="No claims found"
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Claim</h3>
              <button 
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateClaim}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Policy *</label>
                  <select
                    className="form-input"
                    value={form.policy_id}
                    onChange={(e) => setForm(prev => ({ ...prev, policy_id: e.target.value }))}
                    required
                  >
                    <option value="">Select a policy</option>
                    {policies.map(policy => (
                      <option key={policy.id} value={policy.id}>
                        {policy.policy_number} - {policy.holder_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Claim Type *</label>
                  <div className="radio-group">
                    {CLAIM_TYPE_OPTIONS.map(type => (
                      <div key={type} className="radio-item">
                        <input
                          type="radio"
                          id={`type-${type}`}
                          name="claim_type"
                          value={type}
                          checked={form.claim_type === type}
                          onChange={(e) => setForm(prev => ({ 
                            ...prev, 
                            claim_type: e.target.value as ClaimType
                          }))}
                          className="radio-input"
                        />
                        <label htmlFor={`type-${type}`}>{type}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Claimant Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.claimant_name}
                    onChange={(e) => setForm(prev => ({ ...prev, claimant_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.claimant_email}
                    onChange={(e) => setForm(prev => ({ ...prev, claimant_email: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.claimant_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, claimant_phone: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Claim Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={form.claim_amount}
                    onChange={(e) => setForm(prev => ({ ...prev, claim_amount: Number(e.target.value) }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Incident Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.incident_date}
                    onChange={(e) => setForm(prev => ({ ...prev, incident_date: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={4}
                    placeholder="Describe the incident..."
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
                  Create Claim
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

export default ClaimsPage;