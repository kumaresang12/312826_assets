import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_validation } from '../api-client';
import type { ValidationResponse } from '../types';

export default function ValidationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [validation, setValidation] = useState<ValidationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_validation(id);
        setValidation(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading validation...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!validation) return <div className="empty-state">Validation not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/validations')}>← Back</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">{validation.module_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${validation.status}`}>{validation.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Execution Time</div>
            <div className="detail-value">{validation.execution_time_ms} ms</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(validation.created_at).toLocaleString()}</div>
          </div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}>
          <div className="detail-label">Test Input</div>
          <div className="detail-value" style={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>{validation.test_input}</div>
        </div>
        {validation.difference_summary && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Difference Summary</div>
            <div className="detail-value">{validation.difference_summary}</div>
          </div>
        )}
        {validation.notes && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{validation.notes}</div>
          </div>
        )}
        <div className="comparison-grid">
          <div className="comparison-box">
            <div className="comparison-title">Java Output</div>
            <div className="comparison-content">{validation.java_output || '—'}</div>
          </div>
          <div className="comparison-box">
            <div className="comparison-title">Python Output</div>
            <div className="comparison-content">{validation.python_output || '—'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}