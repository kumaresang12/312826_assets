import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="stats-grid">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="stat-card">
              <div className="skeleton" style={{ width: '60px', height: '2rem', marginBottom: '0.5rem' }}></div>
              <div className="skeleton" style={{ width: '100px' }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=Active')}>
          <div className="stat-value">{stats?.active_patients ?? 0}</div>
          <div className="stat-label">Active Patients</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/encounters?date_from=${today}&date_to=${today}`)}>
          <div className="stat-value">{stats?.todays_encounters ?? 0}</div>
          <div className="stat-label">Today's Encounters</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/encounters?status=Draft')}>
          <div className="stat-value">{stats?.pending_encounters ?? 0}</div>
          <div className="stat-label">Pending Encounters</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/prescriptions?status=Active')}>
          <div className="stat-value">{stats?.active_prescriptions ?? 0}</div>
          <div className="stat-label">Active Prescriptions</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Recent Patients</div>
          {stats?.recent_patients?.length === 0 && <div className="empty-state">No recent patients</div>}
          {stats?.recent_patients?.map(p => (
            <div key={p.id} className="list-item" onClick={() => navigate(`/patients/${p.id}`)}>
              <div>
                <div style={{ fontWeight: 500 }}>{p.first_name} {p.last_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>MRN: {p.mrn}</div>
              </div>
              <span className={`pill pill-${p.status.toLowerCase()}`}>{p.status}</span>
            </div>
          ))}
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Recent Encounters</div>
          {stats?.recent_encounters?.length === 0 && <div className="empty-state">No recent encounters</div>}
          {stats?.recent_encounters?.map(e => (
            <div key={e.id} className="list-item" onClick={() => navigate(`/encounters/${e.id}`)}>
              <div>
                <div style={{ fontWeight: 500 }}>{e.patient_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{e.chief_complaint}</div>
              </div>
              <span className={`pill pill-${e.status.toLowerCase().replace(' ', '-')}`}>{e.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}