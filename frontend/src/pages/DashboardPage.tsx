import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadStats = async () => {
    try {
      const response = await get_dashboard_stats();
      setStats(response);
      setLoading(false);
    } catch (err) {
      setToast((err as Error).message);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRefresh = async () => {
    setLoading(true);
    await loadStats();
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      {stats && (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/students')}>
              <div className="stat-value">{stats.total_students}</div>
              <div className="stat-label">Total Students</div>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/classes')}>
              <div className="stat-value">{stats.total_classes}</div>
              <div className="stat-label">Total Classes</div>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/attendance')}>
              <div className="stat-value">{stats.today_attendance_rate.toFixed(1)}%</div>
              <div className="stat-label">Today's Attendance Rate</div>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/bulk-upload')}>
              <div className="stat-value">{stats.pending_uploads}</div>
              <div className="stat-label">Pending Uploads</div>
            </div>
          </div>

          {stats.recent_activity && stats.recent_activity.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Recent Activity</h2>
              </div>
              <div className="card-content">
                <div style={{ maxHeight: '300px', overflow: 'auto' }}>
                  {stats.recent_activity.map((activity, index) => (
                    <div 
                      key={index}
                      style={{ 
                        padding: '0.75rem 0',
                        borderBottom: index < stats.recent_activity.length - 1 ? '1px solid var(--color-gray-200)' : 'none'
                      }}
                    >
                      <div style={{ fontSize: '0.875rem', color: 'var(--color-gray-600)' }}>
                        {JSON.stringify(activity)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}