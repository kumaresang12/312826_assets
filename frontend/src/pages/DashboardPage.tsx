import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, PatientResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ padding: 20, color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Welcome to Efa Hospital</h2>
        <button className="btn btn-primary" onClick={() => navigate('/patients', { state: { openCreate: true } })}>
          + Register New Patient
        </button>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        <div className="card stat-card" onClick={() => navigate(`/patients?from_date=${today}`)}>
          <div className="stat-value">{stats.patients_today}</div>
          <div className="stat-label">Registered Today</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.patients_this_week}</div>
          <div className="stat-label">This Week</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.patients_this_month}</div>
          <div className="stat-label">This Month</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/users')}>
          <div className="stat-value">{stats.active_users}</div>
          <div className="stat-label">Active Staff</div>
        </div>
      </div>
      <div className="card recent-list">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <h3 className="recent-title">Recent Registrations</h3>
        </div>
        {stats.recent_registrations.length === 0 ? (
          <div className="empty-state"><div className="empty-text">No recent registrations</div></div>
        ) : (
          stats.recent_registrations.map((p: PatientResponse) => (
            <div key={p.id} className="recent-item" onClick={() => navigate(`/patients/${p.id}`)}>
              <div>
                <div className="recent-name">{p.first_name} {p.last_name}</div>
                <div className="recent-meta">{p.patient_id} • {p.gender} • {p.age} yrs</div>
              </div>
              <div className="recent-meta">{new Date(p.created_at).toLocaleDateString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}