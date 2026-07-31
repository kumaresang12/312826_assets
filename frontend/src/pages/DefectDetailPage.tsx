import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, list_components } from '../api-client';
import type { DefectResponse, DefectUpdate, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}
function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DefectResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [data, comps] = await Promise.all([get_defect(id), list_components({ page_size: 100 })]);
        setItem(data);
        setComponents(comps.items);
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
      description: item.description || undefined,
      component_id: item.component_id || undefined,
      severity: item.severity,
      status: item.status,
      assignee: item.assignee || undefined,
      steps_to_reproduce: item.steps_to_reproduce || undefined,
      expected_behavior: item.expected_behavior || undefined,
      actual_behavior: item.actual_behavior || undefined,
      resolution: item.resolution || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_defect(id, form);
      setItem(updated);
      setShowModal(false);
      setToast('Defect updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Defect not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.defect_number}: {item.title}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Severity</div>
            <div className="detail-value"><span className={`pill pill-${item.severity}`}>{item.severity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">{item.component_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{item.assignee || '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description || '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Steps to Reproduce</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.steps_to_reproduce || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Expected Behavior</div>
            <div className="detail-value">{item.expected_behavior || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Behavior</div>
            <div className="detail-value">{item.actual_behavior || '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Resolution</div>
            <div className="detail-value">{item.resolution || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(item.created_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDate(item.updated_at)}</div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity || ''} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectUpdate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as DefectUpdate['status'] }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Behavior</label>
                <textarea className="form-textarea" value={form.expected_behavior || ''} onChange={e => setForm(f => ({ ...f, expected_behavior: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Behavior</label>
                <textarea className="form-textarea" value={form.actual_behavior || ''} onChange={e => setForm(f => ({ ...f, actual_behavior: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm(f => ({ ...f, resolution: e.target.value }))} />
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
export default DefectDetailPage;