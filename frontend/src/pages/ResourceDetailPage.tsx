import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_resource, update_resource } from '../api-client';
import type { ResourceResponse, ResourceUpdate } from '../types';
export default function ResourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [resource, setResource] = useState<ResourceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<ResourceUpdate>({});
  const [configJson, setConfigJson] = useState('{}');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_resource(id);
        setResource(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!resource) return;
    setForm({
      name: resource.name,
      description: resource.description,
      configuration: resource.configuration,
      tags: resource.tags
    });
    setConfigJson(JSON.stringify(resource.configuration, null, 2));
    setTagsInput(resource.tags?.join(', ') || '');
    setEditOpen(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      let config: Record<string, unknown>;
      try {
        config = JSON.parse(configJson);
      } catch {
        showToast('Invalid JSON in configuration');
        setSubmitting(false);
        return;
      }
      const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
      const updateData: ResourceUpdate = {
        name: form.name,
        description: form.description,
        configuration: config,
        tags
      };
      const updated = await update_resource(id, updateData);
      setResource(updated);
      setEditOpen(false);
      showToast('Resource updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleString();
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  if (loading) return <div className="loading">Loading resource...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!resource) return <div className="error-message">Resource not found</div>;
  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">{resource.name}</h1>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card detail-section">
        <div className="card-header">Resource Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{resource.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{resource.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value" style={{ textTransform: 'capitalize' }}>{resource.resource_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Environment</div>
              <div className="detail-value" style={{ textTransform: 'capitalize' }}>{resource.environment}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={getStatusClass(resource.status)}>{resource.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{resource.description || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tags</div>
              <div className="detail-value">
                {resource.tags?.length ? resource.tags.map(t => <span key={t} className="tag">{t}</span>) : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(resource.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{formatDate(resource.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Configuration</div>
        <div className="card-body">
          <div className="detail-value mono">{JSON.stringify(resource.configuration, null, 2)}</div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Resource</h2>
              <button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Configuration (JSON)</label>
                <textarea className="form-textarea" value={configJson} onChange={e => setConfigJson(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (comma-separated)</label>
                <input className="form-input" value={tagsInput} onChange={e => setTagsInput(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}