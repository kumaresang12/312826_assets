import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { DefectResponse, DefectUpdate } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [defect, setDefect] = useState<DefectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_defect(id);
        setDefect(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!defect) return;
    setForm({ title: defect.title, description: defect.description || '', severity: defect.severity, status: defect.status, steps_to_reproduce: defect.steps_to_reproduce || '', resolution: defect.resolution || '', assigned_to: defect.assigned_to || '' });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_defect(id, form);
      setDefect(updated);
      setShowEditModal(false);
      setToast('Defect updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!defect) return <div className="error">Defect not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{defect.defect_number}</h1>
          <span className={`pill pill-${defect.severity}`}>{defect.severity}</span>
          <span className={`pill pill-${defect.status}`}>{defect.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <h2 style={{ fontSize: 20, marginBottom: 16 }}>{defect.title}</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{defect.component_name}</div></div>
          <div className="detail-item"><div className="detail-label">Reported By</div><div className="detail-value">{defect.reported_by || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{defect.assigned_to || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div></div>
          {defect.description && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{defect.description}</div></div>}
          {defect.steps_to_reproduce && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Steps to Reproduce</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{defect.steps_to_reproduce}</div></div>}
          {defect.resolution && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Resolution</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{defect.resolution}</div></div>}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Defect</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label">Severity</label><select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as DefectUpdate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as DefectUpdate['status'] })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Steps to Reproduce</label><textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm({ ...form, steps_to_reproduce: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolution</label><textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}