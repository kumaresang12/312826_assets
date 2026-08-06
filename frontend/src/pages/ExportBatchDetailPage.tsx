import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_export_batch, retry_export_batch } from '../api-client';
import type { ExportBatchResponse } from '../types';
export default function ExportBatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [batch, setBatch] = useState<ExportBatchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_export_batch(id);
        setBatch(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleRetry = async () => {
    if (!id) return;
    setRetrying(true);
    try {
      const updated = await retry_export_batch(id);
      setBatch(updated);
      setToast('Retry initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRetrying(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!batch) return <div className="card">Batch not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>Batch {batch.batch_number}</h1>
          <p style={{ color: 'var(--text-muted)' }}><span className={`pill pill-${batch.status}`}>{batch.status}</span></p>
        </div>
        <div className="actions">
          {batch.status === 'failed' && (
            <button className="btn btn-primary" onClick={handleRetry} disabled={retrying}>
              {retrying ? 'Retrying...' : 'Retry Export'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Batch Number</div>
            <div className="detail-value">{batch.batch_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${batch.status}`}>{batch.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Record Count</div>
            <div className="detail-value">{batch.record_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Success Count</div>
            <div className="detail-value" style={{ color: 'var(--success)' }}>{batch.success_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Failed Count</div>
            <div className="detail-value" style={{ color: batch.failed_count > 0 ? 'var(--error)' : 'inherit' }}>{batch.failed_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Retry Count</div>
            <div className="detail-value">{batch.retry_count} / 3</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Filename</div>
            <div className="detail-value">{batch.filename || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">MD5 Checksum</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{batch.md5_checksum || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Exported At</div>
            <div className="detail-value">{batch.exported_at ? new Date(batch.exported_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Confirmed At</div>
            <div className="detail-value">{batch.confirmed_at ? new Date(batch.confirmed_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(batch.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(batch.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {batch.notes && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{batch.notes}</div>
          </div>
        )}
        {batch.error_message && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Error Message</div>
            <div className="detail-value" style={{ color: 'var(--error)' }}>{batch.error_message}</div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}