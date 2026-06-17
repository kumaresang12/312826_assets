import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, update_execution } from '../api-client';
import type { ExecutionResponse, ExecutionUpdate, ExecutionStatus } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ExecutionUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_execution(id);
        setExecution(data);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openStatusModal = () => {
    if (!execution) return;
    setForm({
      status: execution.status,
      error_message: execution.error_message || '',
      notes: execution.notes || '',
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_execution(id, form);
      setExecution(updated);
      showToast('Execution updated', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'queued': return 'pill-gray';
      case 'running': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'cancelled': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!execution) return <div className="card">Execution not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{execution.execution_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openStatusModal}>Update Status</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${getStatusClass(execution.status)}`}>{execution.status}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Application</div>
            <div className="detail-value">{execution.application_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">{execution.wave_name || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Started At</div>
            <div className="detail-value">{execution.started_at ? new Date(execution.started_at).toLocaleString() : '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Completed At</div>
            <div className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Duration</div>
            <div className="detail-value">{execution.duration_minutes !== null ? `${execution.duration_minutes} minutes` : '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(execution.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(execution.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {execution.error_message && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Error Message</div>
            <div className="detail-value" style={{ color: 'var(--danger)', background: '#fee2e2', padding: '0.75rem', borderRadius: 'var(--radius)' }}>
              {execution.error_message}
            </div>
          </div>
        )}
        {execution.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{execution.notes}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Execution Status</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ExecutionStatus })}>
                  {EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-textarea" value={form.error_message || ''} onChange={(e) => setForm({ ...form, error_message: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}