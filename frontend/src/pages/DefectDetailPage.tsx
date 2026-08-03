import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, list_components } from '../api-client';
import type { Defect, DefectUpdate, Component } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Defect | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [defectData, compsRes] = await Promise.all([
          get_defect(id),
          list_components({ page_size: 100 }),
        ]);
        setItem(defectData);
        setComponents(compsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title,
      description: item.description ?? undefined,
      component_id: item.component_id ?? undefined,
      severity: item.severity,
      status: item.status,
      reported_by: item.reported_by ?? undefined,
      assigned_to: item.assigned_to ?? undefined,
      resolution_notes: item.resolution_notes ?? undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_defect(id, form);
      setItem(updated);
      setToast('Defect updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getSeverityClass = (severity: string) => {
    return `pill pill-${severity}`;
  };
  const getStatusClass = (status: string) => {
    return `pill pill-${status.replace('_', '-')}`;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Defect not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{item.defect_number}</span>
          <h1 className="detail-title">{item.title}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Severity</div>
            <div className="detail-value"><span className={getSeverityClass(item.severity)}>{item.severity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={getStatusClass(item.status)}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">{item.component_name ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Reported By</div>
            <div className="detail-value">{item.reported_by ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{item.assigned_to ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(item.created_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDate(item.updated_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Resolved At</div>
            <div className="detail-value">{item.resolved_at ? formatDate(item.resolved_at) : '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description ?? '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Resolution Notes</div>
            <div className="detail-value">{item.resolution_notes ?? '-'}</div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" value={form.title ?? ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Component</label>
              <select className="form-select" value={form.component_id ?? ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                <option value="">None</option>
                {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Severity</label>
              <select className="form-select" value={form.severity ?? ''} onChange={(e) => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status ?? ''} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reported By</label>
              <input className="form-input" value={form.reported_by ?? ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To</label>
              <input className="form-input" value={form.assigned_to ?? ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea className="form-textarea" value={form.resolution_notes ?? ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}