import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_service, update_service } from '../api-client';
import type { ServiceResponse, ServiceUpdate, ServiceStatus, Priority } from '../types';
import { SERVICE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editFormData, setEditFormData] = useState<ServiceUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_service(id);
        setService(data);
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
    if (!service) return;
    setEditFormData({
      name: service.name,
      description: service.description,
      java_repository_url: service.java_repository_url,
      python_repository_url: service.python_repository_url,
      team: service.team,
      status: service.status,
      priority: service.priority,
      java_lines_of_code: service.java_lines_of_code,
      python_lines_of_code: service.python_lines_of_code,
      conversion_progress: service.conversion_progress,
      notes: service.notes,
    });
    setEditOpen(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_service(id, editFormData);
      setService(updated);
      setToast('Service updated successfully');
      setEditOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p>Error: {error}</p></div>;
  }
  if (!service) {
    return <div className="card"><p>Service not found</p></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{service.name}</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill pill-${service.status}`}>{service.status.replace('_', ' ')}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`pill pill-${service.priority}`}>{service.priority}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Team</div>
            <div className="detail-value">{service.team}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Conversion Progress</div>
            <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="progress-bar" style={{ width: '120px' }}>
                <div className="progress-fill" style={{ width: `${service.conversion_progress ?? 0}%` }}></div>
              </div>
              <span>{service.conversion_progress ?? 0}%</span>
            </div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Description</div>
            <div className="detail-value">{service.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Java Repository</div>
            <div className="detail-value">
              <a href={service.java_repository_url} target="_blank" rel="noopener noreferrer">
                {service.java_repository_url}
              </a>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Python Repository</div>
            <div className="detail-value">
              {service.python_repository_url ? (
                <a href={service.python_repository_url} target="_blank" rel="noopener noreferrer">
                  {service.python_repository_url}
                </a>
              ) : '-'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Java Lines of Code</div>
            <div className="detail-value">{service.java_lines_of_code?.toLocaleString() ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Python Lines of Code</div>
            <div className="detail-value">{service.python_lines_of_code?.toLocaleString() ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(service.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(service.updated_at).toLocaleString()}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Notes</div>
            <div className="detail-value">{service.notes || '-'}</div>
          </div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="icon-btn" onClick={() => setEditOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.name || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.description || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editFormData.status || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, status: e.target.value as ServiceStatus }))}
                >
                  {SERVICE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editFormData.priority || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, priority: e.target.value as Priority }))}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Team</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.team || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Conversion Progress (%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="100"
                  value={editFormData.conversion_progress ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, conversion_progress: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'toast-error' : ''}`}>{toast}</div>}
    </div>
  );
}