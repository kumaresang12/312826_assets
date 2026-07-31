import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import { PHASE_STATUS_OPTIONS } from '../types';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
export default function PhasesPage() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [form, setForm] = useState<PhaseCreate>({ phase_number: 1, name: '', start_date: '', end_date: '', status: 'not_started', progress_percent: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadPhases = async (status?: string) => {
    try {
      setLoading(true);
      const data = await list_phases({ status: status || undefined });
      setPhases(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPhases(statusFilter); }, [statusFilter]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditingPhase(null);
    setForm({ phase_number: phases.length + 1, name: '', start_date: '', end_date: '', status: 'not_started', progress_percent: 0 });
    setModalOpen(true);
  };
  const openEdit = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setForm({ phase_number: phase.phase_number, name: phase.name, description: phase.description || '', start_date: phase.start_date, end_date: phase.end_date, status: phase.status, progress_percent: phase.progress_percent });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPhase) {
        const updated = await update_phase(editingPhase.id, form as PhaseUpdate);
        setPhases(phases.map(p => p.id === updated.id ? updated : p));
        setToast('Phase updated');
      } else {
        const created = await create_phase(form);
        setPhases([...phases, created]);
        setToast('Phase created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (phase: PhaseResponse) => {
    if (!window.confirm(`Delete phase "${phase.name}"?`)) return;
    try {
      await delete_phase(phase.id);
      setPhases(phases.filter(p => p.id !== phase.id));
      setToast('Phase deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: PhaseStatus) => {
    const colors: Record<PhaseStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getProgressColor = (percent: number) => {
    if (percent < 30) return 'progress-red';
    if (percent < 70) return 'progress-yellow';
    return 'progress-green';
  };
  if (loading) return <div className="loading">Loading phases...</div>;
  if (error) return <div className="empty-state"><h3>Error</h3><p>{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Phase</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {phases.length === 0 ? (
        <div className="empty-state card">
          <h3>No phases found</h3>
          <p>Create your first migration phase to get started.</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Phase</button>
        </div>
      ) : (
        <div className="phase-grid">
          {phases.map(phase => (
            <div key={phase.id} className="card phase-card" onClick={() => navigate(`/components?phase_id=${phase.id}`)}>
              <div className="phase-header">
                <div>
                  <div className="phase-number">Phase {phase.phase_number}</div>
                  <div className="phase-name">{phase.name}</div>
                </div>
                <div className="actions" onClick={(e) => e.stopPropagation()}>
                  <button className="btn btn-icon btn-sm" onClick={() => openEdit(phase)}>✏️</button>
                  <button className="btn btn-icon btn-sm" onClick={() => handleDelete(phase)}>🗑️</button>
                </div>
              </div>
              {getStatusPill(phase.status)}
              <div className="phase-dates">{phase.start_date} → {phase.end_date}</div>
              <div className="phase-progress">
                <div className="phase-progress-label">
                  <span>Progress</span>
                  <span>{phase.progress_percent}%</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${getProgressColor(phase.progress_percent)}`} style={{ width: `${phase.progress_percent}%` }}></div>
                </div>
              </div>
              <div className="phase-meta">
                <span>🧩 {phase.component_count} components</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phase Number *</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.phase_number} onChange={(e) => setForm({ ...form, phase_number: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" maxLength={1000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PhaseStatus })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.progress_percent} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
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