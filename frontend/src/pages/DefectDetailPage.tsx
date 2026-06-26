import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { Defect, DefectUpdate, Severity, DefectStatus } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

const getSeverityPill = (severity: Severity) => {
  const map: Record<Severity, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
  return <span className={`pill ${map[severity]}`}>{severity}</span>;
};
const getStatusPill = (status: DefectStatus) => {
  const map: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [defect, setDefect] = useState<Defect | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);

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

  const openEditModal = () => {
    if (!defect) return;
    setForm({
      title: defect.title, description: defect.description, severity: defect.severity,
      status: defect.status, resolution_notes: defect.resolution_notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_defect(id, form);
      setDefect(updated);
      setModalOpen(false);
      setToast('Defect updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!defect) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{defect.defect_number}</div>
          <h1 className="detail-title">{defect.title}</h1>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            {getSeverityPill(defect.severity)}
            {getStatusPill(defect.status)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Component</div>
              <div className="detail-value">{defect.component_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div>
            </div>
            {defect.description && (
              <div className="detail-field full-width">
                <div className="detail-label">Description</div>
                <div className="detail-value">{defect.description}</div>
              </div>
            )}
            {defect.resolution_notes && (
              <div className="detail-field full-width">
                <div className="detail-label">Resolution Notes</div>
                <div className="detail-value">{defect.resolution_notes}</div>
              </div>
            )}
            {defect.resolved_at && (
              <div className="detail-field">
                <div className="detail-label">Resolved At</div>
                <div className="detail-value">{new Date(defect.resolved_at).toLocaleString()}</div>
              </div>
            )}
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(defect.updated_at).toLocaleString()}</div>
            </div>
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
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={form.severity || ''} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                    {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}