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
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const calculateAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };
  if (loading) {
    return (
      <div>
        <h1 style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/patients', { state: { openCreate: true } })}>
          + Register New Patient
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Registered Today</div>
          <div className="stat-value">{stats?.patients_registered_today ?? 0}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">This Week</div>
          <div className="stat-value">{stats?.patients_registered_this_week ?? 0}</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">This Month</div>
          <div className="stat-value">{stats?.patients_registered_this_month ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Registrations</h3>
          <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
            {stats?.total_active_users ?? 0} active users
          </span>
        </div>
        {stats?.recent_registrations && stats.recent_registrations.length > 0 ? (
          <div className="recent-list">
            {stats.recent_registrations.map((patient: PatientResponse) => (
              <div key={patient.id} className="recent-item" onClick={() => navigate(`/patients/${patient.id}`)}>
                <div>
                  <div className="recent-name">
                    <span className="patient-number">{patient.patient_number}</span>
                    {' — '}{patient.last_name}, {patient.first_name}
                  </div>
                  <div className="recent-info">
                    {formatDate(patient.date_of_birth)} ({calculateAge(patient.date_of_birth)} yrs) • {patient.mobile_phone}
                  </div>
                </div>
                <span className={`pill pill-${patient.gender}`}>{patient.gender}</span>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--gray-500)' }}>No recent registrations</p>
        )}
      </div>
    </div>
  );
}