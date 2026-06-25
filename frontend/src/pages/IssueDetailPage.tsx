import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_issue, update_issue, delete_issue, list_components } from '../api-client';
import type { Issue, IssueUpdate, Component } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';

const severityPill: Record<string, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const issueStatusPill: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', wont_fix: 'pill-gray' };

export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Issue | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<IssueUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_issue(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(); loadComponents(); }, [id]);

  const openEdit = () => {
    if (!item) return;
    setEditForm({
      component_id: item.component_id, title: item.title, description: item.description,
      severity: item.severity, issue_status: item.issue_status, resolution_notes: item.resolution_notes
    });
    setShowEdit(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    try {
      await update_issue(item.id, editForm);
      setShowEdit(false);
      setToast('Issue updated');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item || !window.confirm(`Delete issue "${item.title}"?`)) return;
    try {
      await delete_issue(item.id);
      navigate('/issues');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Issue not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/issues')}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>{item.issue_number}: {item.title}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-section">
          <h3 className="detail-section-title">Overview</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Issue Number</div><div className="detail-value">{item.issue_number}</div></div>
            <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={`pill ${severityPill[item.severity]}`}>{item.severity}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${issueStatusPill[item.issue_status]}`}>{item.issue_status.replace('_', ' ')}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Description</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{item.description}</p>
        </div>
        {item.resolution_notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Resolution Notes</h3>
            <p style={{ whiteSpace: 'pre-wrap' }}>{item.resolution_notes}</p>
          </div>
        )}
        <div className="detail-section">
          <h3 className="detail-section-title">Timestamps</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Issue</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Component</label><select className="form-select" value={editForm.component_id || ''} onChange={e => setEditForm(f => ({ ...f, component_id: e.target.value || null }))}><option value="">None</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Title</label><input className="form-input" required value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" required value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" required value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as typeof editForm.severity }))}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={editForm.issue_status || ''} onChange={e => setEditForm(f => ({ ...f, issue_status: e.target.value as typeof editForm.issue_status }))}>{ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}