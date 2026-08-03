import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { DashboardSummary, PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
const getStatusColor = (status: PhaseStatus) => {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'completed': return 'pill-green';
    case 'blocked': return 'pill-red';
    default: return 'pill-gray';
  }
};
const getProgressColor = (percent: number) => {
  if (percent >= 100) return 'var(--success)';
  if (percent >= 50) return 'var(--info)';
  return 'var(--gray)';
};
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [formData, setFormData] = useState<PhaseCreate>({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    budget: 0,
    status: 'not_started',
    progress_percent: 0
  });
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
      const [summaryData, phasesData] = await Promise.all([
        get_dashboard_summary(),
        list_phases()
      ]);
      setSummary(summaryData);
      setPhases(phasesData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const newPhase = await create_phase(formData);
      setPhases([...phases, newPhase]);
      setShowCreateModal(false);
      resetForm();
      setToast('Phase created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhase) return;
    setSaving(true);
    try {
      const updated = await update_phase(editingPhase.id, formData as PhaseUpdate);
      setPhases(phases.map(p => p.id === updated.id ? updated : p));
      setEditingPhase(null);
      resetForm();
      setToast('Phase updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeletePhase = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this phase?')) return;
    try {
      await delete_phase(id);
      setPhases(phases.filter(p => p.id !== id));
      setToast('Phase deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setFormData({
      name: phase.name,
      description: phase.description || '',
      start_date: phase.start_date,
      end_date: phase.end_date,
      budget: phase.budget,
      status: phase.status,
      progress_percent: phase.progress_percent
    });
  };
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      budget: 0,
      status: 'not_started',
      progress_percent: 0
    });
  };
  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }
  if (error) {
    return <div className="empty-state"><div className="empty-state-title">Error loading dashboard</div><p>{error}</p></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/milestones')}>
            <div className="stat-label">Total Milestones</div>
            <div className="stat-value">{summary.total_milestones}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/milestones?status=completed')}>
            <div className="stat-label">Milestones Completed</div>
            <div className="stat-value success">{summary.milestones_completed}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/milestones?status=at_risk')}>
            <div className="stat-label">Milestones At Risk</div>
            <div className="stat-value danger">{summary.milestones_at_risk}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/milestones')}>
            <div className="stat-label">Milestones Overdue</div>
            <div className="stat-value warning">{summary.milestones_overdue}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/team')}>
            <div className="stat-label">Team Members</div>
            <div className="stat-value">{summary.total_team_members}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/team?certification_status=certified')}>
            <div className="stat-label">Certified Members</div>
            <div className="stat-value success">{summary.certified_members}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Budget</div>
            <div className="stat-value">{formatCurrency(summary.total_budget)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Overall Progress</div>
            <div className="stat-value">{summary.overall_progress_percent}%</div>
          </div>
        </div>
      )}
      <div className="page-header">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Migration Phases</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Phase</button>
      </div>
      {phases.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No phases yet</div>
          <p>Create your first migration phase to get started.</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>+ Add Phase</button>
        </div>
      ) : (
        <div className="phases-grid">
          {phases.map(phase => (
            <div key={phase.id} className="phase-card">
              <div className="phase-header">
                <div className="phase-name">{phase.name}</div>
                <div className="phase-actions">
                  <button className="btn btn-icon btn-sm" onClick={() => openEditModal(phase)} title="Edit">✏️</button>
                  <button className="btn btn-icon btn-sm" onClick={() => handleDeletePhase(phase.id)} title="Delete">🗑️</button>
                </div>
              </div>
              <div className="phase-dates">{phase.start_date} → {phase.end_date}</div>
              <div className="phase-budget">{formatCurrency(phase.budget)}</div>
              <span className={`pill ${getStatusColor(phase.status)}`}>{phase.status.replace(/_/g, ' ')}</span>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${phase.progress_percent}%`, background: getProgressColor(phase.progress_percent) }} />
              </div>
              <div className="progress-label">
                <span>Progress</span>
                <span>{phase.progress_percent}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {(showCreateModal || editingPhase) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setEditingPhase(null); resetForm(); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</div>
              <button className="btn btn-icon" onClick={() => { setShowCreateModal(false); setEditingPhase(null); resetForm(); }}>✕</button>
            </div>
            <form onSubmit={editingPhase ? handleUpdatePhase : handleCreatePhase}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input className="form-input" type="date" value={formData.start_date} onChange={e => setFormData({ ...formData, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input className="form-input" type="date" value={formData.end_date} onChange={e => setFormData({ ...formData, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Budget</label>
                  <input className="form-input" type="number" min="0" step="0.01" value={formData.budget} onChange={e => setFormData({ ...formData, budget: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as PhaseStatus })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress (%)</label>
                  <input className="form-input" type="number" min="0" max="100" value={formData.progress_percent || 0} onChange={e => setFormData({ ...formData, progress_percent: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setEditingPhase(null); resetForm(); }}>Cancel</button>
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