import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TeamMemberResponse } from '../types';
import { MODULE_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);

  const loadModule = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_module(id);
      setModule(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModule();
    loadTeamMembers();
  }, [id]);

  const openEditModal = () => {
    if (!module) return;
    setForm({
      name: module.name,
      description: module.description || '',
      phase: module.phase,
      status: module.status,
      progress_percent: module.progress_percent,
      rollout_percent: module.rollout_percent,
      target_start_week: module.target_start_week || undefined,
      target_end_week: module.target_end_week || undefined,
      assigned_member_id: module.assigned_member_id,
      test_coverage_percent: module.test_coverage_percent,
      bundle_size_kb: module.bundle_size_kb,
      lighthouse_score: module.lighthouse_score,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setShowModal(false);
      setToast('Module updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !module) return;
    if (!window.confirm(`Delete module "${module.name}"?`)) return;
    try {
      await delete_module(id);
      navigate('/modules');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return <div className="error-message">Module not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{module.name}</h1>
          <span className={`pill ${getStatusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value">Phase {module.phase}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">{module.progress_percent}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Rollout</div>
              <div className="detail-value">{module.rollout_percent}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{module.assigned_member_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Start Week</div>
              <div className="detail-value">{module.target_start_week ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target End Week</div>
              <div className="detail-value">{module.target_end_week ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">{module.test_coverage_percent}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Bundle Size</div>
              <div className="detail-value">{module.bundle_size_kb ? `${module.bundle_size_kb} KB` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Lighthouse Score</div>
              <div className="detail-value">{module.lighthouse_score ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          {module.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{module.description}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {PHASE_OPTIONS.map((p) => (
                      <option key={p} value={p}>Phase {p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleUpdate['status'] })}>
                    {MODULE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.progress_percent || 0} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.rollout_percent || 0} onChange={(e) => setForm({ ...form, rollout_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Member</label>
                  <select className="form-select" value={form.assigned_member_id || ''} onChange={(e) => setForm({ ...form, assigned_member_id: e.target.value || null })}>
                    <option value="">None</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage_percent || 0} onChange={(e) => setForm({ ...form, test_coverage_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.lighthouse_score || ''} onChange={(e) => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}