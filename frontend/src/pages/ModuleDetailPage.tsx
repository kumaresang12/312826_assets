import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TeamMemberResponse, ModuleStatus, ModulePhase, RiskLevel } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [moduleData, membersData] = await Promise.all([
          get_module(id),
          list_team_members({ page_size: 100 }),
        ]);
        setModule(moduleData);
        setTeamMembers(membersData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEditModal = () => {
    if (!module) return;
    setForm({
      name: module.name,
      description: module.description,
      phase: module.phase,
      status: module.status,
      risk_level: module.risk_level,
      progress_percent: module.progress_percent,
      target_date: module.target_date,
      assigned_member_id: module.assigned_member_id,
      notes: module.notes,
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setShowModal(false);
      setToast('Module updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!module) return null;

  const getStatusPill = (status: ModuleStatus) => {
    const colors: Record<ModuleStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getPhasePill = (phase: ModulePhase) => {
    const colors: Record<ModulePhase, string> = {
      phase_1: 'pill-purple', phase_2: 'pill-blue', phase_3: 'pill-teal', phase_4: 'pill-green',
    };
    return <span className={`pill ${colors[phase]}`}>{phase.replace('_', ' ')}</span>;
  };

  const getRiskPill = (risk: RiskLevel) => {
    const colors: Record<RiskLevel, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${colors[risk]}`}>{risk}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{getPhasePill(module.phase)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(module.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Level</div>
            <div className="detail-value">{getRiskPill(module.risk_level)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '120px' }}>
                <div className="progress-fill" style={{ width: `${module.progress_percent}%` }} />
              </div>
              <div className="progress-text">{module.progress_percent}%</div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{module.target_date || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{module.assigned_member_name || 'Unassigned'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(module.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
        {module.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description}</div>
          </div>
        )}
        {module.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{module.notes}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={(e) => setForm({ ...form, phase: e.target.value as ModulePhase })}>
                  {MODULE_PHASE_OPTIONS.map((p) => (<option key={p} value={p}>{p.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Risk Level</label>
                <select className="form-select" value={form.risk_level || ''} onChange={(e) => setForm({ ...form, risk_level: e.target.value as RiskLevel })}>
                  {RISK_LEVEL_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress ({form.progress_percent || 0}%)</label>
                <input type="range" min="0" max="100" value={form.progress_percent || 0} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} style={{ width: '100%' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_member_id || ''} onChange={(e) => setForm({ ...form, assigned_member_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}