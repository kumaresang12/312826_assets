import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, delete_defect, list_components, list_team_members } from '../api-client';
import type { DefectResponse, DefectUpdate, ComponentResponse, TeamMemberResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DefectResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_defect(id);
      setItem(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [compRes, teamRes] = await Promise.all([
        list_components({ page_size: 100 }),
        list_team_members({ page_size: 100 })
      ]);
      setComponents(compRes.items);
      setTeamMembers(teamRes.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    loadRelated();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id,
      assignee_id: item.assignee_id,
      steps_to_reproduce: item.steps_to_reproduce,
      expected_behavior: item.expected_behavior,
      actual_behavior: item.actual_behavior,
      resolution_notes: item.resolution_notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_defect(id, form);
      setToast('Defect updated');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      navigate('/defects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!item) return <div className="empty-state"><div className="empty-icon">❌</div>Defect not found</div>;

  const sevClass = (s: string) => {
    const map: Record<string, string> = { p0: 'red', p1: 'orange', p2: 'yellow', p3: 'gray' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  const statusClass = (s: string) => {
    const map: Record<string, string> = { open: 'red', investigating: 'orange', in_progress: 'blue', resolved: 'green', closed: 'gray' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/defects')}>← Back to Defects</a>
      <div className="page-header">
        <h1 className="page-title">{item.defect_number}: {item.title}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={sevClass(item.severity)}>{item.severity.toUpperCase()}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={statusClass(item.status)}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_name}</div></div>
            <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee_name || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Steps to Reproduce</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.steps_to_reproduce || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Expected Behavior</div><div className="detail-value">{item.expected_behavior || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Actual Behavior</div><div className="detail-value">{item.actual_behavior || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Resolution Notes</div><div className="detail-value">{item.resolution_notes || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Defect</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity || ''} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectUpdate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as DefectUpdate['status'] }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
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
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm(f => ({ ...f, resolution_notes: e.target.value }))} />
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