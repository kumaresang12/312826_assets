import { useState, useEffect } from 'react';
import { list_phases, update_phase } from '../api-client';
import type { Phase, PhaseUpdate } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
export default function PhasesPage() {
  const [phases, setPhases] = useState<Phase[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editPhase, setEditPhase] = useState<Phase | null>(null);
  const [phaseForm, setPhaseForm] = useState<PhaseUpdate>({});
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_phases();
      setPhases(res.items);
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
  if (loading) return <div className="loading">Loading phases...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Project Phases</h1>
      </div>
      <div className="phase-cards">
        {phases.map(phase => (
          <div key={phase.id} className="card" style={{ cursor: 'pointer' }} onClick={() => handlePhaseEdit(phase)}>
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                  <div className="phase-number">Phase {phase.phase_number}</div>
                  <div className="phase-name">{phase.name}</div>
                </div>
                <span className={`pill pill-${phase.status}`}>{phase.status.replace('_', ' ')}</span>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>{phase.description}</p>
              <div className="detail-row">
                <span className="detail-label">Components</span>
                <span className="detail-value">{phase.completed_components} / {phase.target_components}</span>
              </div>
              <div className="progress-bar" style={{ marginBottom: '1rem' }}>
                <div className={`progress-fill ${getProgressColor(phase.target_components > 0 ? (phase.completed_components / phase.target_components) * 100 : 0)}`} style={{ width: `${phase.target_components > 0 ? (phase.completed_components / phase.target_components) * 100 : 0}%` }} />
              </div>
              <div className="detail-row">
                <span className="detail-label">Budget</span>
                <span className="detail-value">{formatCurrency(phase.budget_spent)} / {formatCurrency(phase.budget_allocated)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Timeline</span>
                <span className="detail-value">{phase.start_date || '—'} → {phase.end_date || '—'}</span>
              </div>
              {(phase.test_coverage !== null || phase.lighthouse_score !== null) && (
                <div style={{ marginTop: '0.75rem', display: 'flex', gap: '1rem' }}>
                  {phase.test_coverage !== null && (
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Coverage</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ flex: 1 }}>
                          <div className={`progress-fill ${getProgressColor(phase.test_coverage)}`} style={{ width: `${phase.test_coverage}%` }} />
                        </div>
                        <span style={{ fontSize: '0.75rem' }}>{phase.test_coverage.toFixed(0)}%</span>
                      </div>
                    </div>
                  )}
                  {phase.lighthouse_score !== null && (
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Lighthouse</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ flex: 1 }}>
                          <div className={`progress-fill ${getProgressColor(phase.lighthouse_score)}`} style={{ width: `${phase.lighthouse_score}%` }} />
                        </div>
                        <span style={{ fontSize: '0.75rem' }}>{phase.lighthouse_score}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {phases.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <p className="empty-text">No phases found</p>
        </div>
      )}
      {editPhase && (
        <div className="modal-overlay" onClick={() => setEditPhase(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Phase {editPhase.phase_number}: {editPhase.name}</h3>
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