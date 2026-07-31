import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TeamMemberResponse } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';

const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-red' };
const phaseColors: Record<string, string> = { foundation: 'pill-purple', pilot: 'pill-blue', core: 'pill-teal', complete: 'pill-green' };

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, team] = await Promise.all([get_module(id), list_team_members({ page_size: 100 })]);
      setModule(mod);
      setTeamMembers(team.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [id]);

  const openEdit = () => {
    if (module) {
      setEditForm({
        name: module.name,
        description: module.description ?? undefined,
        phase: module.phase,
        status: module.status,
        priority: module.priority,
        progress_percent: module.progress_percent,
        planned_start_week: module.planned_start_week,
        planned_end_week: module.planned_end_week,
        actual_start_week: module.actual_start_week,
        actual_end_week: module.actual_end_week,
        assigned_member_id: module.assigned_member_id,
        angular_components_count: module.angular_components_count,
        react_components_migrated: module.react_components_migrated,
        test_coverage_percent: module.test_coverage_percent,
        notes: module.notes ?? undefined,
      });
      setShowEdit(true);
    }
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_module(id, editForm);
      setShowEdit(false);
      loadData();
      setToast('Module updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      navigate('/modules');
    } catch (e) { setToast((e as Error).message); }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error || !module) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error || 'Module not found'}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value"><span className={`pill ${phaseColors[module.phase]}`}>{module.phase}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[module.status]}`}>{module.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{module.priority}</div></div>
            <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{module.progress_percent}%</div></div>
            <div className="detail-item"><div className="detail-label">Planned Weeks</div><div className="detail-value">{module.planned_start_week} - {module.planned_end_week}</div></div>
            <div className="detail-item"><div className="detail-label">Actual Weeks</div><div className="detail-value">{module.actual_start_week || '—'} - {module.actual_end_week || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{module.assigned_member_name || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Angular Components</div><div className="detail-value">{module.angular_components_count}</div></div>
            <div className="detail-item"><div className="detail-label">React Migrated</div><div className="detail-value">{module.react_components_migrated}</div></div>
            <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{module.test_coverage_percent.toFixed(1)}%</div></div>
            <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{module.description || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{module.notes || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Module</span><button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phase</label><select className="form-input" value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as ModuleUpdate['phase'] }))}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="form-input" min={1} max={15} value={editForm.priority || 1} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Progress %</label><input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent || 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-input" value={editForm.assigned_member_id || ''} onChange={e => setEditForm(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Test Coverage %</label><input type="number" className="form-input" min={0} max={100} step={0.1} value={editForm.test_coverage_percent || 0} onChange={e => setEditForm(f => ({ ...f, test_coverage_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}