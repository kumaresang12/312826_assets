import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_team_members } from '../api-client';
import type { Component, ComponentUpdate, TeamMember, ComponentStatus, ComponentComplexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_component(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadData(); loadTeamMembers(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path,
      react_path: item.react_path || undefined,
      complexity: item.complexity,
      status: item.status,
      phase: item.phase,
      assignee_id: item.assignee_id || undefined,
      test_coverage: item.test_coverage ?? undefined,
      notes: item.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill pill-${item.complexity}`}>{item.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">Phase {item.phase}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{item.assignee_name || 'Unassigned'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{item.angular_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{item.react_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">{item.test_coverage !== null ? `${item.test_coverage}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {item.description && (
          <div className="detail-item" style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        )}
        {item.notes && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{item.notes}</div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm((f) => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm((f) => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={(e) => setForm((f) => ({ ...f, complexity: e.target.value as ComponentComplexity }))}>
                  {COMPONENT_COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={(e) => setForm((f) => ({ ...f, phase: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}