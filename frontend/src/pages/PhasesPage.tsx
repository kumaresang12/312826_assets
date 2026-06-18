import { useState, useEffect } from 'react';
import { list_phases, update_phase } from '../api-client';
import type { PhaseResponse, PhaseUpdateRequest, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
export default function PhasesPage() {
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editPhase, setEditPhase] = useState<PhaseResponse | null>(null);
  const [phaseForm, setPhaseForm] = useState<PhaseUpdateRequest>({ status: 'not_started', notes: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_phases();
      setPhases(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditPhase = (phase: PhaseResponse) => {
    setEditPhase(phase);
    setPhaseForm({ status: phase.status, notes: phase.notes || '' });
  };
  const handleUpdatePhase = async () => {
    if (!editPhase) return;
    setSaving(true);
    try {
      const updated = await update_phase(editPhase.id, phaseForm);
      setPhases(prev => prev.map(p => p.id === updated.id ? updated : p));
      setEditPhase(null);
      setToast('Phase updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getCoverageColor = (coverage: number) => {
    if (coverage >= 80) return 'green';
    if (coverage >= 50) return 'yellow';
    return 'red';
  };
  if (loading) return <div className="card">Loading phases...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
      </div>
      <div className="phase-grid">
        {phases.map(phase => (
          <div key={phase.id} className={`phase-card ${phase.status}`}>
            <div className="phase-header">
              <div>
                <div className="phase-number">Phase {phase.phase_number}</div>
                <div className="phase-name">{phase.name}</div>
              </div>
              <button className="btn btn-sm btn-secondary" onClick={() => openEditPhase(phase)}>Update</button>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', marginBottom: '0.5rem' }}>{phase.description}</p>
            <div style={{ marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Weeks {phase.start_week} - {phase.end_week}</span>
            </div>
            <span className={`pill ${phase.status === 'completed' ? 'pill-green' : phase.status === 'in_progress' ? 'pill-blue' : 'pill-gray'}`}>
              {phase.status.replace('_', ' ')}
            </span>
            <div className="phase-progress">
              <div className="phase-progress-text">
                <span>{phase.completed_components}/{phase.total_components} components</span>
                <span>{phase.progress_percentage.toFixed(0)}%</span>
              </div>
              <div className="progress-bar">
                <div className={`progress-fill ${getCoverageColor(phase.progress_percentage)}`} style={{ width: `${phase.progress_percentage}%` }} />
              </div>
            </div>
            {phase.notes && <p style={{ fontSize: '0.75rem', color: 'var(--gray-600)', marginTop: '0.5rem', fontStyle: 'italic' }}>{phase.notes}</p>}
          </div>
        ))}
      </div>
      {editPhase && (
        <div className="modal-overlay" onClick={() => setEditPhase(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Phase {editPhase.phase_number}: {editPhase.name}</h3>
              <button className="modal-close" onClick={() => setEditPhase(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={phaseForm.status} onChange={e => setPhaseForm({ ...phaseForm, status: e.target.value as PhaseStatus })}>
                  {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={phaseForm.notes || ''} onChange={e => setPhaseForm({ ...phaseForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditPhase(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdatePhase} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}