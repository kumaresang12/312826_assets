import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_dataset, update_dataset, delete_dataset } from '../api-client';
import type { DatasetResponse, DatasetUpdateRequest } from '../types';
import { DATASET_STATUS_OPTIONS } from '../types';
export default function DatasetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState<DatasetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<DatasetUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_dataset(id);
        setDataset(data);
      } catch (e) {
        setError((e as Error).message);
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
  const openEditModal = () => {
    if (!dataset) return;
    setEditForm({
      name: dataset.name,
      description: dataset.description || '',
      status: dataset.status,
      freshness_threshold_minutes: dataset.freshness_threshold_minutes,
      enable_temporal_tracking: dataset.enable_temporal_tracking,
      enable_immutable_layers: dataset.enable_immutable_layers,
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_dataset(id, editForm);
      setDataset(updated);
      showToast('Dataset updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this dataset?')) return;
    try {
      await delete_dataset(id);
      navigate('/datasets');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!dataset) return null;
  return (
    <div>
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1.5rem' }}>{dataset.name}</h2>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${dataset.status}`}>{dataset.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Data Source</div>
            <div className="detail-value"><span className={`pill pill-${dataset.data_source}`}>{dataset.data_source}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Record Count</div>
            <div className="detail-value">{dataset.record_count.toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Freshness Threshold</div>
            <div className="detail-value">{dataset.freshness_threshold_minutes} minutes</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Temporal Tracking</div>
            <div className="detail-value">{dataset.enable_temporal_tracking ? <span className="icon-check">✓ Enabled</span> : <span className="icon-x">✕ Disabled</span>}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Immutable Layers</div>
            <div className="detail-value">{dataset.enable_immutable_layers ? <span className="icon-check">✓ Enabled</span> : <span className="icon-x">✕ Disabled</span>}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Last Sync</div>
            <div className="detail-value">{dataset.last_sync_at ? new Date(dataset.last_sync_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(dataset.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(dataset.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {dataset.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{dataset.description}</div>
          </div>
        )}
        <div style={{ marginTop: '1.5rem' }}>
          <div className="detail-label">Schema Definition</div>
          <div className="detail-value mono">{dataset.schema_definition}</div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Dataset</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DatasetUpdateRequest['status'] }))}>
                  {DATASET_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Freshness Threshold (minutes)</label>
                <input type="number" className="form-input" value={editForm.freshness_threshold_minutes || ''} onChange={(e) => setEditForm((f) => ({ ...f, freshness_threshold_minutes: Number(e.target.value) }))} min={1} max={1440} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.enable_temporal_tracking ?? true} onChange={(e) => setEditForm((f) => ({ ...f, enable_temporal_tracking: e.target.checked }))} />
                  Enable Temporal Tracking
                </label>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.enable_immutable_layers ?? true} onChange={(e) => setEditForm((f) => ({ ...f, enable_immutable_layers: e.target.checked }))} />
                  Enable Immutable Layers
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}