import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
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

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <h2>Error</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={loadStats}>Retry</button>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Student onboarding overview</p>
        <button className="btn btn-outline" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.total_students.toLocaleString()}</div>
          <div className="stat-label">Total Students</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/students?status=enrolled')}>
          <div className="stat-value">{stats.enrolled_students.toLocaleString()}</div>
          <div className="stat-label">Enrolled Students</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-value">{stats.pending_documents.toLocaleString()}</div>
          <div className="stat-label">Pending Documents</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/students?status=completed')}>
          <div className="stat-value">{stats.completed_onboarding.toLocaleString()}</div>
          <div className="stat-label">Completed Onboarding</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.average_completion_time.toFixed(1)} days</div>
          <div className="stat-label">Average Completion Time</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>
    </div>
  );
}