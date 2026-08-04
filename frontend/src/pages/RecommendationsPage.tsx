import { useState, useEffect } from 'react';
import { get_recommendations, approve_recommendation, reject_recommendation } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { RecommendationResponse, RecommendationListParams } from '../types';
import { RECOMMENDATION_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';

function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<RecommendationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<RecommendationListParams>({});
  const [showApprovalModal, setShowApprovalModal] = useState<RecommendationResponse | null>(null);
  const [showRejectionModal, setShowRejectionModal] = useState<RecommendationResponse | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadRecommendations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      const result = await get_recommendations(filters);
      setRecommendations(result.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showApprovalModal || !approvalComment.trim()) return;

    try {
      setProcessingId(showApprovalModal.id);
      const updated = await approve_recommendation(showApprovalModal.id, { comment: approvalComment });
      setRecommendations(prev => prev.map(rec => rec.id === updated.id ? updated : rec));
      setShowApprovalModal(null);
      setApprovalComment('');
      setToast('Recommendation approved successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showRejectionModal || !rejectionReason.trim()) return;

    try {
      setProcessingId(showRejectionModal.id);
      const updated = await reject_recommendation(showRejectionModal.id, { reason: rejectionReason });
      setRecommendations(prev => prev.map(rec => rec.id === updated.id ? updated : rec));
      setShowRejectionModal(null);
      setRejectionReason('');
      setToast('Recommendation rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const columns: Column<RecommendationResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'incident_id', header: 'Incident ID' },
    {
      key: 'risk_level',
      header: 'Risk Level',
      render: (value) => <span className={`pill pill-${value}`}>{value}</span>
    },
    {
      key: 'confidence_score',
      header: 'Confidence',
      render: (value) => (
        <div>
          <div style={{ fontSize: '12px', marginBottom: '4px' }}>
            {(Number(value) * 100).toFixed(1)}%
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Number(value) * 100}%` }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{value}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        row.status === 'pending' ? (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setShowApprovalModal(row)}
              disabled={processingId === row.id}
              className="button button-success"
            >
              Approve
            </button>
            <button
              onClick={() => setShowRejectionModal(row)}
              disabled={processingId === row.id}
              className="button button-error"
            >
              Reject
            </button>
          </div>
        ) : null
      )
    }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recommendations</h2>
        </div>

        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {RECOMMENDATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Risk Level</label>
            <select
              value={filters.risk_level || ''}
              onChange={(e) => setFilters({ ...filters, risk_level: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {RISK_LEVEL_OPTIONS.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={recommendations}
          columns={columns}
          loading={loading}
          emptyMessage="No recommendations found"
        />
      </div>

      {showApprovalModal && (
        <div className="modal" onClick={() => setShowApprovalModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Recommendation</h3>
              <button onClick={() => setShowApprovalModal(null)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleApprove}>
              <div className="modal-body">
                <p style={{ marginBottom: '16px', color: 'var(--gray-600)' }}>
                  <strong>{showApprovalModal.title}</strong>
                </p>
                <div className="form-group">
                  <label className="form-label">Approval Comment *</label>
                  <textarea
                    required
                    value={approvalComment}
                    onChange={(e) => setApprovalComment(e.target.value)}
                    className="textarea"
                    placeholder="Please provide a comment for approval..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowApprovalModal(null)} className="button button-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!approvalComment.trim() || processingId === showApprovalModal.id}
                  className="button button-success"
                >
                  {processingId === showApprovalModal.id ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectionModal && (
        <div className="modal" onClick={() => setShowRejectionModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Recommendation</h3>
              <button onClick={() => setShowRejectionModal(null)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="modal-body">
                <p style={{ marginBottom: '16px', color: 'var(--gray-600)' }}>
                  <strong>{showRejectionModal.title}</strong>
                </p>
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="textarea"
                    placeholder="Please provide a reason for rejection..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowRejectionModal(null)} className="button button-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!rejectionReason.trim() || processingId === showRejectionModal.id}
                  className="button button-error"
                >
                  {processingId === showRejectionModal.id ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default RecommendationsPage;