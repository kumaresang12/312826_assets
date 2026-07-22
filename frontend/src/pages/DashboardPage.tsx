import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!stats) {
    return <div className="error">No stats available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-value">{stats.active_patients}</div>
          <div className="stat-label">Active Patients</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/appointments')}>
          <div className="stat-value">{stats.total_appointments}</div>
          <div className="stat-label">Total Appointments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/appointments?date_from=' + new Date().toISOString().split('T')[0] + '&date_to=' + new Date().toISOString().split('T')[0])}>
          <div className="stat-value">{stats.todays_appointments}</div>
          <div className="stat-label">Today's Appointments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/appointments?status=completed')}>
          <div className="stat-value">{stats.completed_appointments}</div>
          <div className="stat-label">Completed Appointments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/appointments?status=cancelled')}>
          <div className="stat-value">{stats.cancelled_appointments}</div>
          <div className="stat-label">Cancelled Appointments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/clinicians')}>
          <div className="stat-value">{stats.total_clinicians}</div>
          <div className="stat-label">Total Clinicians</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/clinicians?status=active')}>
          <div className="stat-value">{stats.active_clinicians}</div>
          <div className="stat-label">Active Clinicians</div>
        </div>
      </div>
    </div>
  );
}