import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_resource, update_resource } from '../api-client';
import type { ResourceResponse, ResourceUpdate, ResourceStatus } from '../types';
import { RESOURCE_STATUS_OPTIONS } from '../types';
const statusColors: Record<ResourceStatus, string> = {
  provisioning: 'pill-blue',
  active: 'pill-green',
  failed: 'pill-red',
  decommissioned: 'pill-gray'
};
export default function ResourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [resource, setResource] = useState<ResourceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<ResourceUpdate>({});
  const [configText, setConfigText] = useState('{}');
  const [tagsText, setTagsText] = useState('{}');
  const [submitting, setSubmitting] = useState(false);
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_resource(id);
      setResource(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!resource) return;
    setFormData({
      name: resource.name,
      configuration: resource.configuration,
      tags: resource.tags,
      description: resource.description,
      status: resource.status
    });
    setConfigText(JSON.stringify(resource.configuration, null, 2));
    setTagsText(resource.tags ? JSON.stringify(resource.tags, null, 2) : '{}');
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      let config: Record<string, unknown>;
      let tags: Record<string, string> | null = null;
      try { config = JSON.parse(configText); } catch { setToast('Invalid configuration JSON'); setSubmitting(false); return; }
      try { tags = tagsText.trim() ? JSON.parse(tagsText) : null; } catch { setToast('Invalid tags JSON'); setSubmitting(false); return; }
      await update_resource(id, { ...formData, configuration: config, tags });
      setToast('Resource updated');
      setShowModal(false);
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!resource) return null;
  return (
    <div>
      <div className="detail-page">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{resource.name}</h1>
            <span className={`pill ${statusColors[resource.status]}`}>{resource.status}</span>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/resources')}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">ID</div>
            <div className="detail-value">{resource.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Type</div>
            <div className="detail-value">{resource.resource_type}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Region</div>
            <div className="detail-value">{resource.region}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(resource.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(resource.updated_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{resource.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Configuration</div>
            <div className="detail-value"><pre style={{ fontSize: '0.8rem', background: '#f3f4f6', padding: '0.5rem', borderRadius: '4px', overflow: 'auto' }}>{JSON.stringify(resource.configuration, null, 2)}</pre></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tags</div>
            <div className="detail-value"><pre style={{ fontSize: '0.8rem', background: '#f3f4f6', padding: '0.5rem', borderRadius: '4px', overflow: 'auto' }}>{resource.tags ? JSON.stringify(resource.tags, null, 2) : '-'}</pre></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Resource</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name || ''} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Configuration (JSON)</label>
                <textarea className="form-control" value={configText} onChange={e => setConfigText(e.target.value)} rows={4} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (JSON)</label>
                <textarea className="form-control" value={tagsText} onChange={e => setTagsText(e.target.value)} rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={formData.status || ''} onChange={e => setFormData(f => ({ ...f, status: e.target.value as ResourceStatus }))}>
                  {RESOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}