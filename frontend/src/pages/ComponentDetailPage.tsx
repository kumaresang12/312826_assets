import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_team_members } from '../api-client';
import type { Component, ComponentUpdate, TeamMember, ComponentStatus, Phase, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_component(id);
        setItem(data);
        const team = await list_team_members({ page_size: 100 });
        setTeamMembers(team.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name, description: item.description, angular_path: item.angular_path,
      react_path: item.react_path, status: item.status, phase: item.phase,
      complexity: item.complexity, estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours, assigned_to: item.assigned_to,
      test_coverage: item.test_coverage, notes: item.notes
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

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '24px' }}>{item.name}</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{item.status.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">{item.phase.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value">{item.complexity}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{item.assigned_to_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value">{item.angular_path}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value">{item.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{item.test_coverage !== null ? `${item.test_coverage}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div></div>
        </div>
        {item.description && <div style={{ marginTop: '20px' }}><div className="detail-label">Description</div><p>{item.description}</p></div>}
        {item.notes && <div style={{ marginTop: '20px' }}><div className="detail-label">Notes</div><p>{item.notes}</p></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Component</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={e => setForm({ ...form, phase: e.target.value as Phase })}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" value={form.actual_hours ?? ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}