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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients?status=waiting')}>
          <div className="stat-label">Patients Waiting</div>
          <div className="stat-value">{stats.patients_waiting}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=in_treatment')}>
          <div className="stat-label">In Treatment</div>
          <div className="stat-value">{stats.patients_in_treatment}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/beds?status=available')}>
          <div className="stat-label">Beds Available</div>
          <div className="stat-value">{stats.beds_available} / {stats.beds_total}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medications?status=pending')}>
          <div className="stat-label">Pending Medications</div>
          <div className="stat-value">{stats.pending_medications}</div>
        </div>
        <div className="stat-card critical">
          <div className="stat-label">Critical Patients (ESI 1-2)</div>
          <div className="stat-value critical">{stats.critical_patients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Wait Time</div>
          <div className="stat-value">{stats.average_wait_time_minutes} min</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Beds Occupied</div>
          <div className="stat-value">{stats.beds_occupied}</div>
        </div>
      </div>
    </div>
  );
}