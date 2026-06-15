import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { DefectResponse, DefectUpdate, DefectPriority, DefectStatus, DefectType } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS, DEFECT_TYPE_OPTIONS } from '../types';

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DefectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try { const d = await get_defect(id); setItem(d); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ title: item.title, description: item.description || '', priority: item.priority, status: item.status, defect_type: item.defect_type, assigned_to: item.assigned_to || '', root_cause: item.root_cause || '', resolution_notes: item.resolution_notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try { await update_defect(id, form); setModalOpen(false); load(); setToast({ msg: 'Defect updated', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/defects')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.defect_number}: {item.title}</h1>
          <div className="detail-meta">
            <span className={`pill ${item.priority === 'P0' ? 'pill-red' : item.priority === 'P1' ? 'pill-orange' : 'pill-yellow'}`}>{item.priority}</span>
            <span className={`pill ${item.status === 'open' ? 'pill-red' : item.status === 'resolved' ? 'pill-green' : 'pill-blue'}`}>{item.status.replace('_', ' ')}</span>
            {item.sla_breached && <span className="sla-warning">⚠️ SLA Breached</span>}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Details</h3>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Type</div><div className="detail-field-value"><span className="pill pill-purple">{item.defect_type.replace('_', ' ')}</span></div></div>
            <div className="detail-field"><div className="detail-field-label">Assigned To</div><div className="detail-field-value">{item.assigned_to || 'Unassigned'}</div></div>
            <div className="detail-field"><div className="detail-field-label">SLA Due</div><div className="detail-field-value">{item.sla_due_at ? new Date(item.sla_due_at).toLocaleString() : 'N/A'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Created</div><div className="detail-field-value">{new Date(item.created_at).toLocaleString()}</div></div>
            {item.resolved_at && <div className="detail-field"><div className="detail-field-label">Resolved</div><div className="detail-field-value">{new Date(item.resolved_at).toLocaleString()}</div></div>}
          </div>
          {item.description && <div style={{ marginTop: 16 }}><div className="detail-field-label">Description</div><div className="detail-field-value">{item.description}</div></div>}
          {item.root_cause && <div style={{ marginTop: 16 }}><div className="detail-field-label">Root Cause</div><div className="detail-field-value">{item.root_cause}</div></div>}
          {item.resolution_notes && <div style={{ marginTop: 16 }}><div className="detail-field-label">Resolution Notes</div><div className="detail-field-value">{item.resolution_notes}</div></div>}
        </div>
      </div>
      {item.selenium_test_id && (
        <div className="detail-section">
          <h3 className="detail-section-title">Related Test</h3>
          <div className="card"><button className="btn btn-secondary" onClick={() => navigate(`/selenium-tests/${item.selenium_test_id}`)}>View: {item.selenium_test_name}</button></div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Defect</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as DefectPriority })}>{DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.defect_type || ''} onChange={e => setForm({ ...form, defect_type: e.target.value as DefectType })}>{DEFECT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Root Cause</label><input className="form-input" value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}