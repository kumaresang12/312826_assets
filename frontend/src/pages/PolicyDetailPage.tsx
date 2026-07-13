import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PolicyResponse } from '../types';
import { get_policy } from '../api-client';

function PolicyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadPolicy(id);
    }
  }, [id]);

  const loadPolicy = async (policyId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_policy(policyId);
      setPolicy(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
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

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US');
  };

  const getStatusClassName = (status: string) => {
    return `status-pill status-${status}`;
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="loading-spinner"></div>
        Loading policy details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        {error}
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="error-message">
        Policy not found
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policy Details</h1>
        <p className="page-subtitle">View policy information</p>
      </div>

      <div className="detail-actions">
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Policy #{policy.policy_number}</h2>
          <span className={getStatusClassName(policy.status)}>
            {policy.status}
          </span>
        </div>

        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Policy ID</div>
              <div className="detail-value">{policy.id}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Policy Type</div>
              <div className="detail-value capitalize">{policy.policy_type}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Holder Name</div>
              <div className="detail-value">{policy.holder_name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{policy.holder_email}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{policy.holder_phone || 'N/A'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Premium Amount</div>
              <div className="detail-value currency">{formatCurrency(policy.premium_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Deductible</div>
              <div className="detail-value">{policy.deductible ? formatCurrency(policy.deductible) : 'N/A'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Effective Date</div>
              <div className="detail-value">{formatDate(policy.effective_date)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Expiration Date</div>
              <div className="detail-value">{policy.expiration_date ? formatDate(policy.expiration_date) : 'N/A'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(policy.created_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDateTime(policy.updated_at)}</div>
            </div>
          </div>

          {policy.coverage_limits && Object.keys(policy.coverage_limits).length > 0 && (
            <div style={{ marginTop: '32px' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>Coverage Limits</h3>
              <div style={{ background: 'var(--gray-50)', padding: '16px', borderRadius: '8px' }}>
                <pre style={{ margin: 0, fontSize: '14px', color: 'var(--gray-700)' }}>
                  {JSON.stringify(policy.coverage_limits, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PolicyDetailPage;