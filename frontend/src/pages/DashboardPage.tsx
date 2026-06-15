import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_recent_activity } from '../api-client';
import type { DashboardSummaryResponse, ActivityItem } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([get_dashboard_summary(), get_recent_activity(10)]);
        setSummary(s);
        setActivity(a.items);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <div className="page-loading">Loading dashboard...</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and projects</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20, cursor: 'pointer' }} onClick={() => navigate('/worklist?status=Mark%20as%20Completed')}>
          <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>Pending Tasks</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: 'var(--color-secondary)' }}>{summary?.pending_tasks || 0}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20, cursor: 'pointer' }} onClick={() => navigate('/worklist?status=Completed')}>
          <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>Completed Tasks</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: 'var(--color-surface)' }}>{summary?.completed_tasks || 0}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20, cursor: 'pointer' }} onClick={() => navigate('/projects?status=Active')}>
          <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>Active Projects</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: 'var(--color-secondary)' }}>{summary?.active_projects || 0}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>Total Clients</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: 'var(--color-secondary)' }}>{summary?.total_clients || 0}</div>
        </div>
      </div>
      <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20 }}>
        <h2 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Recent Activity</h2>
        {activity.length === 0 ? (
          <div className="empty-state-text">No recent activity</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activity.map(item => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => {
                if (item.entity_type === 'project') navigate(`/projects/${item.entity_id}`);
                else if (item.entity_type === 'task') navigate('/worklist');
              }}>
                <div style={{ fontSize: 13, color: 'var(--color-secondary)' }}>{item.description}</div>
                <div style={{ fontSize: 12, color: 'var(--color-primary)', marginLeft: 'auto' }}>{new Date(item.occurred_at).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}