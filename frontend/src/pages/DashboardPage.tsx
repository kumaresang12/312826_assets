import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner" />Loading dashboard...</div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!stats) return null;
  const statCards = [
    { label: 'Waiting Patients', value: stats.waiting_patients, icon: '⏳', color: '#CA8A04', onClick: () => navigate('/patients?status=waiting') },
    { label: 'In Treatment', value: stats.in_treatment_patients, icon: '🩺', color: '#2563EB', onClick: () => navigate('/patients?status=in_treatment') },
    { label: 'Available Beds', value: stats.available_beds, icon: '🛏️', color: '#16A34A', onClick: () => navigate('/beds?status=available') },
    { label: 'Pending Meds', value: stats.pending_medications, icon: '💊', color: '#EA580C', onClick: () => navigate('/medications?status=pending') },
    { label: 'Pending Handoffs', value: stats.pending_handoffs, icon: '📋', color: '#DC2626', onClick: () => navigate('/handoffs?status=pending') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Emergency Room Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-icon" style={{ background: `${card.color}20`, color: card.color }}>{card.icon}</div>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Department Overview</div>
          <div className="card-body">
            <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <div className="detail-item">
                <div className="detail-label">Total Patients</div>
                <div className="detail-value">{stats.total_patients}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Total Beds</div>
                <div className="detail-value">{stats.total_beds}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Occupied Beds</div>
                <div className="detail-value">{stats.occupied_beds}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Avg Wait Time</div>
                <div className="detail-value">{stats.average_wait_time_minutes} min</div>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Patients by Triage Level (ESI)</div>
          <div className="card-body">
            <div className="triage-breakdown">
              <div className="triage-item level-1">
                <div className="triage-count">{stats.patients_by_triage_level.level_1}</div>
                <div className="triage-label">Level 1</div>
              </div>
              <div className="triage-item level-2">
                <div className="triage-count">{stats.patients_by_triage_level.level_2}</div>
                <div className="triage-label">Level 2</div>
              </div>
              <div className="triage-item level-3">
                <div className="triage-count">{stats.patients_by_triage_level.level_3}</div>
                <div className="triage-label">Level 3</div>
              </div>
              <div className="triage-item level-4">
                <div className="triage-count">{stats.patients_by_triage_level.level_4}</div>
                <div className="triage-label">Level 4</div>
              </div>
              <div className="triage-item level-5">
                <div className="triage-count">{stats.patients_by_triage_level.level_5}</div>
                <div className="triage-label">Level 5</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}