import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">ER Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/patients?status=waiting')}>
          <div className="stat-label">Waiting</div>
          <div className="stat-value">{stats.patients_waiting}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=in_treatment')}>
          <div className="stat-label">In Treatment</div>
          <div className="stat-value">{stats.patients_in_treatment}</div>
        </div>
        <div className="stat-card critical" onClick={() => navigate('/patients?triage_level=1')}>
          <div className="stat-label">Critical (ESI 1)</div>
          <div className="stat-value">{stats.critical_patients}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card success" onClick={() => navigate('/beds?status=available')}>
          <div className="stat-label">Beds Available</div>
          <div className="stat-value">{stats.beds_available}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/beds?status=occupied')}>
          <div className="stat-label">Beds Occupied</div>
          <div className="stat-value">{stats.beds_occupied}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/beds?status=cleaning')}>
          <div className="stat-label">Beds Cleaning</div>
          <div className="stat-value">{stats.beds_cleaning}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/medications?status=pending')}>
          <div className="stat-label">Pending Meds</div>
          <div className="stat-value">{stats.pending_medications}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Patients by Triage Level</h3>
        <div className="triage-grid">
          <div className="triage-item" style={{ background: '#fee2e2' }}>
            <div className="triage-item-label">ESI 1</div>
            <div className="triage-item-value" style={{ color: 'var(--triage-1)' }}>{stats.patients_by_triage?.level_1 ?? 0}</div>
          </div>
          <div className="triage-item" style={{ background: '#ffedd5' }}>
            <div className="triage-item-label">ESI 2</div>
            <div className="triage-item-value" style={{ color: 'var(--triage-2)' }}>{stats.patients_by_triage?.level_2 ?? 0}</div>
          </div>
          <div className="triage-item" style={{ background: '#fef9c3' }}>
            <div className="triage-item-label">ESI 3</div>
            <div className="triage-item-value" style={{ color: '#92400e' }}>{stats.patients_by_triage?.level_3 ?? 0}</div>
          </div>
          <div className="triage-item" style={{ background: '#dcfce7' }}>
            <div className="triage-item-label">ESI 4</div>
            <div className="triage-item-value" style={{ color: 'var(--triage-4)' }}>{stats.patients_by_triage?.level_4 ?? 0}</div>
          </div>
          <div className="triage-item" style={{ background: '#dbeafe' }}>
            <div className="triage-item-label">ESI 5</div>
            <div className="triage-item-value" style={{ color: 'var(--triage-5)' }}>{stats.patients_by_triage?.level_5 ?? 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}