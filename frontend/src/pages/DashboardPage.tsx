import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_waves, update_wave } from '../api-client';
import type { DashboardStatsResponse, WaveResponse, WaveUpdateRequest } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [waveForm, setWaveForm] = useState<WaveUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, wavesRes] = await Promise.all([get_dashboard_stats(), list_waves()]);
      setStats(statsRes);
      setWaves(wavesRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditWave = (wave: WaveResponse) => {
    setEditWave(wave);
    setWaveForm({
      status: wave.status,
      actual_hours: wave.actual_hours,
      traffic_percentage: wave.traffic_percentage,
      actual_end_date: wave.actual_end_date || undefined
    });
  };
  const handleWaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editWave) return;
    setSaving(true);
    try {
      await update_wave(editWave.id, waveForm);
      setToast('Wave updated');
      setEditWave(null);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!stats) return <div className="empty-state"><p>Failed to load dashboard</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=migrated')}>
          <div className="stat-value">{stats.components_migrated}</div>
          <div className="stat-label">Components Migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=in_progress')}>
          <div className="stat-value">{stats.components_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=pending')}>
          <div className="stat-value">{stats.components_pending}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-value">{stats.open_issues_count}</div>
          <div className="stat-label">Open Issues</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?severity=p1')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.p1_issues_count}</div>
          <div className="stat-label">P1 Issues</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.overall_progress_percent.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span>Hours: {stats.total_actual_hours.toFixed(0)} / {stats.total_estimated_hours.toFixed(0)} estimated</span>
          <span>Current Wave: {stats.current_wave} | Traffic: {stats.current_traffic_percentage}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${Math.min(100, (stats.total_actual_hours / stats.total_estimated_hours) * 100)}%` }} />
        </div>
      </div>
      <h2 style={{ marginBottom: '1rem' }}>Migration Waves</h2>
      <div className="wave-grid">
        {waves.map(wave => (
          <div key={wave.id} className="wave-card">
            <div className="wave-header">
              <div>
                <div className="wave-title">Wave {wave.wave_number}: {wave.name}</div>
                <span className={`pill pill-${wave.status.replace('_', '-')}`}>{wave.status.replace('_', ' ')}</span>
              </div>
              <button className="btn btn-secondary" onClick={() => openEditWave(wave)}>Edit</button>
            </div>
            <div className="wave-info">
              <span>{wave.description}</span>
              <span>📅 {wave.start_date} → {wave.target_end_date}</span>
              <span>⏱️ {wave.actual_hours} / {wave.planned_hours} hours</span>
              <span>🚀 Traffic: {wave.traffic_percentage}%</span>
            </div>
            <div className="wave-progress">
              <div className="wave-progress-label">
                <span>Components</span>
                <span>{wave.components_completed} / {wave.components_total}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: wave.components_total > 0 ? `${(wave.components_completed / wave.components_total) * 100}%` : '0%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      {editWave && (
        <div className="modal-overlay" onClick={() => setEditWave(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Wave {editWave.wave_number}</h3>
              <button className="btn btn-icon" onClick={() => setEditWave(null)}>✕</button>
            </div>
            <form onSubmit={handleWaveSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={waveForm.status || ''} onChange={e => setWaveForm({ ...waveForm, status: e.target.value as WaveUpdateRequest['status'] })}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" value={waveForm.actual_hours ?? ''} onChange={e => setWaveForm({ ...waveForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Traffic Percentage</label>
                  <input type="number" min="0" max="100" className="form-input" value={waveForm.traffic_percentage ?? ''} onChange={e => setWaveForm({ ...waveForm, traffic_percentage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                {waveForm.status === 'completed' && (
                  <div className="form-group">
                    <label className="form-label">Actual End Date</label>
                    <input type="date" className="form-input" value={waveForm.actual_end_date || ''} onChange={e => setWaveForm({ ...waveForm, actual_end_date: e.target.value })} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditWave(null)}>Cancel</button>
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