import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_submission_details } from '../api-client';
import type { IdentitySubmissionDetailResponse } from '../types';

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<IdentitySubmissionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    const loadData = async () => {
      try {
        const response = await get_submission_details(id);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading submission details...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Submission Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <p className="form-error">Error: {error || 'Submission not found'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submission Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Basic Information</h2>
          </div>
          <div className="card-content">
            <div className="detail-field">
              <div className="detail-label">Document Type</div>
              <div className="detail-value">{data.document_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`status-badge status-${data.status}`}>{data.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">File Name</div>
              <div className="detail-value">{data.file_name || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">File Size</div>
              <div className="detail-value">{data.file_size ? `${Math.round(data.file_size / 1024)} KB` : '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(data.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(data.updated_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Verified</div>
              <div className="detail-value">{data.verified_at ? new Date(data.verified_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Expires</div>
              <div className="detail-value">{data.expires_at ? new Date(data.expires_at).toLocaleString() : '-'}</div>
            </div>
          </div>
        </div>

        {data.extracted_data && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Extracted Data</h2>
            </div>
            <div className="card-content">
              <div className="detail-field">
                <div className="detail-label">Full Name</div>
                <div className="detail-value">{data.extracted_data.full_name || '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Date of Birth</div>
                <div className="detail-value">{data.extracted_data.date_of_birth ? new Date(data.extracted_data.date_of_birth).toLocaleDateString() : '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Document Number</div>
                <div className="detail-value">{data.extracted_data.document_number || '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Expiration Date</div>
                <div className="detail-value">{data.extracted_data.expiration_date ? new Date(data.extracted_data.expiration_date).toLocaleDateString() : '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Issuing Country</div>
                <div className="detail-value">{data.extracted_data.issuing_country || '-'}</div>
              </div>
            </div>
          </div>
        )}

        {data.quality_metrics && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Quality Metrics</h2>
            </div>
            <div className="card-content">
              <div className="detail-field">
                <div className="detail-label">DPI</div>
                <div className="detail-value">{data.quality_metrics.dpi || '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Blur Score</div>
                <div className="detail-value">{data.quality_metrics.blur_score || '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Glare Detected</div>
                <div className="detail-value">{data.quality_metrics.glare_detected !== null ? (data.quality_metrics.glare_detected ? 'Yes' : 'No') : '-'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Orientation Correct</div>
                <div className="detail-value">{data.quality_metrics.orientation_correct !== null ? (data.quality_metrics.orientation_correct ? 'Yes' : 'No') : '-'}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {data.notes && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Notes</h2>
          </div>
          <div className="card-content">
            <p>{data.notes}</p>
          </div>
        </div>
      )}

      {data.rejection_reason && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Rejection Reason</h2>
          </div>
          <div className="card-content">
            <p className="form-error">{data.rejection_reason}</p>
          </div>
        </div>
      )}

      {data.processing_history && data.processing_history.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Processing History</h2>
          </div>
          <div className="card-content">
            {data.processing_history.map((item, index) => (
              <div key={index} className="history-item">
                <div className="history-action">{item.action}</div>
                {item.reason && <div>{item.reason}</div>}
                <div className="history-meta">
                  By {item.performed_by} on {new Date(item.performed_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}