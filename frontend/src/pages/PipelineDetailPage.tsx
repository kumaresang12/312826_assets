import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, start_pipeline, pause_pipeline } from '../api-client';
import { SOURCE_TYPE_OPTIONS, TARGET_COLLECTION_OPTIONS } from '../types';
import type { PipelineResponse, PipelineUpdate, SourceType, TargetCollection } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_pipeline(id);
        setPipeline(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!pipeline) return;
    setForm({
      name: pipeline.name,
      description: pipeline.description || undefined,
      source_connection_string: pipeline.source_connection_string,
      source_table: pipeline.source_table || undefined,
      sync_interval_minutes: pipeline.sync_interval_minutes,
      batch_size: pipeline.batch_size,
      enable_dual_write: pipeline.enable_dual_write,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_pipeline(id, form);
      setPipeline(updated);
      setShowModal(false);
      setToast('Pipeline updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleToggleStatus = async () => {
    if (!id || !pipeline) return;
    setActionLoading(true);
    try {
      let updated: PipelineResponse;
      if (pipeline.status === 'active') {
        updated = await pause_pipeline(id);
      } else {
        updated = await start_pipeline(id);
      }
      setPipeline(updated);
      setToast(pipeline.status === 'active' ? 'Pipeline paused' : 'Pipeline started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-active';
      case 'paused': return 'pill-paused';
      case 'error': return 'pill-error';
      case 'completed': return 'pill-info';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="spinner"></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--error)' }}>Error: {error}</div></div>;
  if (!pipeline) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{pipeline.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {(pipeline.status === 'active' || pipeline.status === 'paused' || pipeline.status === 'error') && (
            <button className="btn btn-secondary" onClick={handleToggleStatus} disabled={actionLoading}>
              {actionLoading ? '⏳ Loading...' : pipeline.status === 'active' ? '⏸️ Pause' : '▶️ Start'}
            </button>
          )}
          <button className="btn btn-primary" onClick={openEdit}>✏️ Edit Pipeline</button>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Pipeline Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill ${getStatusClass(pipeline.status)}`}>{pipeline.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Source Type</div>
              <div className="detail-value">{pipeline.source_type.replace('_', ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Collection</div>
              <div className="detail-value">{pipeline.target_collection}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Sync Interval</div>
              <div className="detail-value">{pipeline.sync_interval_minutes} minutes</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Batch Size</div>
              <div className="detail-value">{pipeline.batch_size.toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Records Synced</div>
              <div className="detail-value">{pipeline.records_synced.toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Dual Write</div>
              <div className="detail-value">{pipeline.enable_dual_write ? '✅ Enabled' : '❌ Disabled'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Sync</div>
              <div className="detail-value">{pipeline.last_sync_at ? new Date(pipeline.last_sync_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Source Table</div>
              <div className="detail-value">{pipeline.source_table || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Connection String</div>
              <div className="detail-value" style={{ wordBreak: 'break-all' }}>{pipeline.source_connection_string}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{pipeline.description || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(pipeline.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Pipeline</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Connection String</label>
                <input className="form-input" value={form.source_connection_string || ''} onChange={(e) => setForm({ ...form, source_connection_string: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Table</label>
                <input className="form-input" value={form.source_table || ''} onChange={(e) => setForm({ ...form, source_table: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Sync Interval (minutes)</label>
                <input className="form-input" type="number" min="1" max="1440" value={form.sync_interval_minutes || 60} onChange={(e) => setForm({ ...form, sync_interval_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Batch Size</label>
                <input className="form-input" type="number" min="100" max="10000" value={form.batch_size || 1000} onChange={(e) => setForm({ ...form, batch_size: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.enable_dual_write ?? true} onChange={(e) => setForm({ ...form, enable_dual_write: e.target.checked })} />
                  <span>Enable Dual Write</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}