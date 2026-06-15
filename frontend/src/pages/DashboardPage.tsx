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

  if (loading) return <div className="loading-spinner">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return <div className="empty-state">No stats available.</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your work</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{ padding: 20, background: '#fff', borderRadius: 12, border: '1px solid #E1E6EA', cursor: 'pointer' }} onClick={() => navigate('/worklist?status=pending')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#1B203C' }}>{stats.pending_tasks}</div>
          <div style={{ fontSize: 14, color: '#75787A' }}>Pending Tasks</div>
        </div>
        <div style={{ padding: 20, background: '#fff', borderRadius: 12, border: '1px solid #E1E6EA', cursor: 'pointer' }} onClick={() => navigate('/worklist?status=completed')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#59C0B7' }}>{stats.completed_tasks_today}</div>
          <div style={{ fontSize: 14, color: '#75787A' }}>Completed Today</div>
        </div>
        <div style={{ padding: 20, background: '#fff', borderRadius: 12, border: '1px solid #E1E6EA' }}>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#DD3C3C' }}>{stats.overdue_tasks}</div>
          <div style={{ fontSize: 14, color: '#75787A' }}>Overdue Tasks</div>
        </div>
        <div style={{ padding: 20, background: '#fff', borderRadius: 12, border: '1px solid #E1E6EA', cursor: 'pointer' }} onClick={() => navigate('/projects?status=active')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#8C47D1' }}>{stats.active_projects}</div>
          <div style={{ fontSize: 14, color: '#75787A' }}>Active Projects</div>
        </div>
      </div>
      <div style={{ padding: 20, background: '#fff', borderRadius: 12, border: '1px solid #E1E6EA' }}>
        <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 500 }}>Tasks by Type</h3>
        <div style={{ display: 'flex', gap: 24 }}>
          <div><span style={{ color: '#59C0B7' }}>●</span> Review: {stats.tasks_by_type.review}</div>
          <div><span style={{ color: '#8C47D1' }}>●</span> Approval: {stats.tasks_by_type.approval}</div>
          <div><span style={{ color: '#DD3C3C' }}>●</span> Input Required: {stats.tasks_by_type.input_required}</div>
        </div>
      </div>
    </div>
  );
}