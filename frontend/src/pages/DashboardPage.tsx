import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_phases, update_phase } from '../api-client';
import type { DashboardStats, Phase, PhaseUpdate } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editPhase, setEditPhase] = useState<Phase | null>(null);
  const [phaseForm, setPhaseForm] = useState<PhaseUpdate>({});
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, phasesRes] = await Promise.all([get_dashboard_stats(), list_phases()]);
      setStats(statsRes);
      setPhases(phasesRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handlePhaseEdit = (phase: Phase) => {
    setEditPhase(phase);
    setPhaseForm({
      status: phase.status,
      start_date: phase.start_date || '',
      end_date: phase.end_date || '',
      budget_spent: phase.budget_spent,
      test_coverage: phase.test_coverage ?? undefined,
      lighthouse_score: phase.lighthouse_score ?? undefined,
    });
  };
  const handlePhaseSubmit = async () => {
    if (!editPhase) return;
    try {
      const updated = await update_phase(editPhase.id, phaseForm);
      setPhases(phases.map(p => p.id === updated.id ? updated : p));
      setEditPhase(null);
      setToast('Phase updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const getProgressColor = (val: number | null) => {
    if (val === null) return 'progress-gray';
    if (val < 50) return 'progress-red';
    if (val < 80) return 'progress-yellow';
    return 'progress-green';
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (!stats) return <div className="empty-state"><p>Failed to load dashboard</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.completed_components}</div>
          <div className="stat-sub">{stats.completion_percentage.toFixed(1)}% complete</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{stats.in_progress_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--text-secondary)' }}>{stats.pending_components}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Current Phase</div>
          <div className="stat-value">Phase {stats.current_phase}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Budget</div>
          <div className="stat-value">{formatCurrency(stats.budget_spent)}</div>
          <div className="stat-sub">of {formatCurrency(stats.total_budget)} ({formatCurrency(stats.budget_remaining)} remaining)</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Team Size</div>
          <div className="stat-value">{stats.team_size}</div>
          <div className="stat-sub">Avg skill: {stats.average_skill_level.toFixed(1)}/10</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Metrics</div>
          <div className="stat-value">{stats.average_lighthouse_score?.toFixed(0) ?? '-'}</div>
          <div className="stat-sub">Lighthouse | Coverage: {stats.average_test_coverage?.toFixed(0) ?? '-'}%</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Project Phases</div>
        <div className="card-body">
          <div className="phase-cards">
            {phases.map(phase => (
              <div key={phase.id} className="phase-card" onClick={() => handlePhaseEdit(phase)}>
                <div className="phase-number">Phase {phase.phase_number}</div>
                <div className="phase-name">{phase.name}</div>
                <span className={`pill pill-${phase.status}`}>{phase.status.replace('_', ' ')}</span>
                <div className="phase-progress">
                  <div className="phase-progress-label">
                    <span>Progress</span>
                    <span>{phase.completed_components}/{phase.target_components}</span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${getProgressColor(phase.target_components > 0 ? (phase.completed_components / phase.target_components) * 100 : 0)}`}
                      style={{ width: `${phase.target_components > 0 ? (phase.completed_components / phase.target_components) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Budget: {formatCurrency(phase.budget_spent)} / {formatCurrency(phase.budget_allocated)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {editPhase && (
        <div className="modal-overlay" onClick={() => setEditPhase(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Phase {editPhase.phase_number}</h3>
              <button className="modal-close" onClick={() => setEditPhase(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={phaseForm.status || ''} onChange={e => setPhaseForm({ ...phaseForm, status: e.target.value as PhaseUpdate['status'] })}>
                  {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={phaseForm.start_date || ''} onChange={e => setPhaseForm({ ...phaseForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={phaseForm.end_date || ''} onChange={e => setPhaseForm({ ...phaseForm, end_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Budget Spent</label>
                <input type="number" className="form-input" min="0" step="0.01" value={phaseForm.budget_spent ?? ''} onChange={e => setPhaseForm({ ...phaseForm, budget_spent: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={phaseForm.test_coverage ?? ''} onChange={e => setPhaseForm({ ...phaseForm, test_coverage: parseFloat(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" min="0" max="100" value={phaseForm.lighthouse_score ?? ''} onChange={e => setPhaseForm({ ...phaseForm, lighthouse_score: parseInt(e.target.value) || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditPhase(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handlePhaseSubmit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}