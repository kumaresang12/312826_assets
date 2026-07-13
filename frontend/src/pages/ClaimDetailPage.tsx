import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ClaimResponse, ClaimUpdateRequest, CLAIM_STATUS_OPTIONS } from '../types';
import { get_claim, update_claim } from '../api-client';

function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<ClaimUpdateRequest>({});

  useEffect(() => {
    if (id) {
      loadClaim(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadClaim = async (claimId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_claim(claimId);
      setClaim(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (claim) {
      setForm({
        status: claim.status,
        claim_amount: claim.claim_amount,
        description: claim.description,
        reviewer_notes: claim.reviewer_notes
      });
      setShowEditModal(true);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    try {
      const updatedClaim = await update_claim(id, form);
      setClaim(updatedClaim);
      setShowEditModal(false);
      setToast('Claim updated successfully');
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

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US');
  };

  const getStatusClassName = (status: string) => {
    return `status-pill status-${status}`;
  };

  const getComplexityClassName = (score: number) => {
    if (score <= 24) return 'complexity-score complexity-low';
    if (score <= 74) return 'complexity-score complexity-medium';
    return 'complexity-score complexity-high';
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="loading-spinner"></div>
        Loading claim details...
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

  if (!claim) {
    return (
      <div className="error-message">
        Claim not found
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claim Details</h1>
        <p className="page-subtitle">View and manage claim information</p>
      </div>

      <div className="detail-actions">
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
        <button 
          className="btn btn-primary"
          onClick={handleEdit}
        >
          Edit Claim
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Claim #{claim.claim_number}</h2>
          <span className={getStatusClassName(claim.status)}>
            {claim.status.replace('_', ' ')}
          </span>
        </div>

        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Claim ID</div>
              <div className="detail-value">{claim.id}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Policy Number</div>
              <div className="detail-value">{claim.policy_number}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Claim Type</div>
              <div className="detail-value capitalize">{claim.claim_type}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Claimant Name</div>
              <div className="detail-value">{claim.claimant_name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{claim.claimant_email}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{claim.claimant_phone || 'N/A'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Claim Amount</div>
              <div className="detail-value currency">{formatCurrency(claim.claim_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Incident Date</div>
              <div className="detail-value">{formatDate(claim.incident_date)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Complexity Score</div>
              <div className="detail-value">
                <span className={getComplexityClassName(claim.complexity_score)}>
                  {claim.complexity_score}
                </span>
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Assigned Specialist</div>
              <div className="detail-value">{claim.assigned_specialist || 'Unassigned'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(claim.created_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDateTime(claim.updated_at)}</div>
            </div>
          </div>

          {claim.description && (
            <div className="detail-item" style={{ marginBottom: '24px' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{claim.description}</div>
            </div>
          )}

          {claim.reviewer_notes && (
            <div className="detail-item">
              <div className="detail-label">Reviewer Notes</div>
              <div className="detail-value">{claim.reviewer_notes}</div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Claim</h3>
              <button 
                className="btn btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={form.status || ''}
                    onChange={(e) => setForm(prev => ({ 
                      ...prev, 
                      status: e.target.value as any
                    }))}
                  >
                    <option value="">Select status</option>
                    {CLAIM_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Claim Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={form.claim_amount || ''}
                    onChange={(e) => setForm(prev => ({ 
                      ...prev, 
                      claim_amount: Number(e.target.value) 
                    }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm(prev => ({ 
                      ...prev, 
                      description: e.target.value 
                    }))}
                    rows={4}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reviewer Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.reviewer_notes || ''}
                    onChange={(e) => setForm(prev => ({ 
                      ...prev, 
                      reviewer_notes: e.target.value 
                    }))}
                    rows={3}
                    placeholder="Add reviewer comments..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Claim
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

export default ClaimDetailPage;