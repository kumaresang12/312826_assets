import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { DashboardStats, PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [phasesOpen, setPhasesOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [form, setForm] = useState<PhaseCreate>({ phase_number: 1, name: '', description: '', target_components: 1, target_coverage: 80, start_date: '', end_date: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p] = await Promise.all([get_dashboard_stats(), list_phases()]);
      setStats(s);
      setPhases(p);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const openCreateModal = () => {
    setEditingPhase(null);
    setForm({ phase_number: phases.length + 1, name: '', description: '', target_components: 1, target_coverage: 80, start_date: '', end_date: '' });
    setModalOpen(true);
  };
  const openEditModal = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setForm({ phase_number: phase.phase_number, name: phase.name, description: phase.description, target_components: phase.target_components, target_coverage: phase.target_coverage, start_date: phase.start_date, end_date: phase.end_date });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPhase) {
        const data: PhaseUpdate = { name: form.name, description: form.description, target_components: form.target_components, target_coverage: form.target_coverage, start_date: form.start_date, end_date: form.end_date };
        const updated = await update_phase(editingPhase.id, data);
        setPhases(phases.map(p => p.id === updated.id ? updated : p));
        setToast('Phase updated');
      } else {
        const created = await create_phase(form);
        setPhases([...phases, created]);
        setToast('Phase created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (phase: PhaseResponse) => {
    if (!window.confirm(`Delete phase "${phase.name}"?`)) return;
    try {
      await delete_phase(phase.id);
      setPhases(phases.filter(p => p.id !== phase.id));
      setToast('Phase deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: PhaseStatus) => {
    const classes: Record<PhaseStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green' };
    const labels: Record<PhaseStatus, string> = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };
    return <span className={`pill ${classes[status]}`}>{labels[status]}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>{error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>↻ Refresh</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card card" onClick={() => navigate('/components')}>
            <div className="stat-value">{stats.total_components}</div>
            <div className="stat-label">Total Components</div>
          </div>
          <div className="stat-card card" onClick={() => navigate('/components?status=completed')}>
            <div className="stat-value">{stats.completed_components}</div>
            <div className="stat-label">Completed</div>
            <div className="stat-sublabel">{stats.overall_progress_percent.toFixed(1)}% Progress</div>
          </div>
          <div className="stat-card card" onClick={() => navigate('/components?status=in_progress')}>
            <div className="stat-value">{stats.in_progress_components}</div>
            <div className="stat-label">In Progress</div>
          </div>
          <div className="stat-card card" onClick={() => navigate('/defects?status=open')}>
            <div className="stat-value">{stats.open_defects}</div>
            <div className="stat-label">Open Defects</div>
          </div>
          <div className={`stat-card card ${stats.p0_defects > 0 ? 'alert' : ''}`} onClick={() => navigate('/defects?severity=p0')}>
            <div className="stat-value" style={{ color: stats.p0_defects > 0 ? 'var(--color-danger)' : undefined }}>{stats.p0_defects}</div>
            <div className="stat-label">P0 Defects</div>
          </div>
          <div className="stat-card card">
            <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
            <div className="stat-label">Avg Test Coverage</div>
          </div>
          <div className="stat-card card">
            <div className="stat-value">Phase {stats.current_phase_number}</div>
            <div className="stat-label">{stats.current_phase_name || 'Current Phase'}</div>
          </div>
        </div>
      )}
      <div className="section">
        <div className="section-header" onClick={() => setPhasesOpen(!phasesOpen)}>
          <h2 className="section-title">Phases {phasesOpen ? '▼' : '▶'}</h2>
          <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); openCreateModal(); }}>+ Add Phase</button>
        </div>
        {phasesOpen && (
          <div className="phase-grid">
            {phases.map(phase => (
              <div key={phase.id} className="phase-card card">
                <div className="phase-card-header">
                  <div>
                    <div className="phase-number">Phase {phase.phase_number}</div>
                    <div className="phase-name">{phase.name}</div>
                  </div>
                  <div className="actions">
                    {getStatusPill(phase.status)}
                    <button className="btn btn-icon" onClick={() => openEditModal(phase)}>✏️</button>
                    <button className="btn btn-icon" onClick={() => handleDelete(phase)}>🗑️</button>
                  </div>
                </div>
                <p className="phase-desc">{phase.description}</p>
                <div className="phase-stats">
                  <span className="phase-stat-label">Target:</span>
                  <span className="phase-stat-value">{phase.target_components}</span>
                  <span className="phase-stat-label">Completed:</span>
                  <span className="phase-stat-value">{phase.completed_components}</span>
                  <span className="phase-stat-label">Coverage:</span>
                  <span className="phase-stat-value">{phase.target_coverage}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${phase.target_components > 0 ? (phase.completed_components / phase.target_components) * 100 : 0}%` }}></div>
                </div>
                <div className="phase-dates">{phase.start_date} → {phase.end_date}</div>
              </div>
            ))}
            {phases.length === 0 && <div className="empty-state"><p>No phases yet</p></div>}
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Phase Number</label>
                  <input type="number" className="form-input" value={form.phase_number ?? ''} onChange={e => setForm({ ...form, phase_number: Number(e.target.value) })} min={0} max={10} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name ?? ''} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={100} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" value={form.description ?? ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Components</label>
                  <input type="number" className="form-input" value={form.target_components ?? ''} onChange={e => setForm({ ...form, target_components: Number(e.target.value) })} min={1} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Coverage (%)</label>
                  <input type="number" className="form-input" value={form.target_coverage ?? ''} onChange={e => setForm({ ...form, target_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                {editingPhase && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editingPhase.status} onChange={e => {
                      const status = e.target.value as PhaseStatus;
                      update_phase(editingPhase.id, { status }).then(() => { loadData(); setToast('Status updated'); }).catch(err => setToast((err as Error).message));
                    }}>
                      {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date ?? ''} onChange={e => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date ?? ''} onChange={e => setForm({ ...form, end_date: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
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