import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_issue, update_issue, list_components } from '../api-client';
import type { IssueResponse, IssueUpdateRequest, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<IssueResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<IssueUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [issueRes, componentsRes] = await Promise.all([get_issue(id), list_components({ page_size: 100 })]);
      setItem(issueRes);
      setComponents(componentsRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id || undefined,
      assignee: item.assignee,
      steps_to_reproduce: item.steps_to_reproduce,
      resolution: item.resolution
    });
    setShowEdit(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_issue(id, editForm);
      setToast('Issue updated');
      setShowEdit(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Issue not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{item.issue_number}: {item.title}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <span className={`pill pill-${item.severity}`}>{item.severity.toUpperCase()}</span>
        <span className={`pill pill-${item.status.replace('_', '-')}`}>{item.status.replace('_', ' ')}</span>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
        </div>
        {item.description && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Description</div>
            <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{item.description}</p>
          </div>
        )}
        {item.steps_to_reproduce && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Steps to Reproduce</div>
            <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{item.steps_to_reproduce}</p>
          </div>
        )}
        {item.resolution && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#d1fae5', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Resolution</div>
            <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{item.resolution}</p>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Issue</h3>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm({ ...editForm, severity: e.target.value as IssueUpdateRequest['severity'] })}>
                    {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as IssueUpdateRequest['status'] })}>
                    {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={editForm.component_id || ''} onChange={e => setEditForm({ ...editForm, component_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={e => setEditForm({ ...editForm, steps_to_reproduce: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea className="form-textarea" value={editForm.resolution || ''} onChange={e => setEditForm({ ...editForm, resolution: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}