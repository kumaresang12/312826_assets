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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats.active_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/exams')}>
          <div className="stat-label">Total Exams</div>
          <div className="stat-value">{stats.total_exams}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/exams?status=published')}>
          <div className="stat-label">Upcoming Exams</div>
          <div className="stat-value">{stats.upcoming_exams}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/registrations')}>
          <div className="stat-label">Total Registrations</div>
          <div className="stat-value">{stats.total_registrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/results?status=pending')}>
          <div className="stat-label">Pending Results</div>
          <div className="stat-value">{stats.pending_results}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Recent Exams</div>
          <div className="card-body">
            <div className="recent-list">
              {stats.recent_exams.slice(0, 5).map(exam => (
                <div key={exam.id} className="recent-item">
                  <div>
                    <div className="recent-item-title">{exam.title}</div>
                    <div className="recent-item-sub">{exam.exam_code} • {formatDate(exam.exam_date)}</div>
                  </div>
                  <span className={`pill pill-${exam.status}`}>{exam.status}</span>
                </div>
              ))}
              {stats.recent_exams.length === 0 && <div className="empty-state">No recent exams</div>}
            </div>
          </div>
          <a className="view-all-link" onClick={() => navigate('/exams')}>View All Exams →</a>
        </div>
        <div className="card">
          <div className="card-header">Recent Registrations</div>
          <div className="card-body">
            <div className="recent-list">
              {stats.recent_registrations.slice(0, 5).map(reg => (
                <div key={reg.id} className="recent-item">
                  <div>
                    <div className="recent-item-title">{reg.student_name}</div>
                    <div className="recent-item-sub">{reg.exam_title} • {formatDate(reg.registration_date)}</div>
                  </div>
                  <span className={`pill pill-${reg.status}`}>{reg.status}</span>
                </div>
              ))}
              {stats.recent_registrations.length === 0 && <div className="empty-state">No recent registrations</div>}
            </div>
          </div>
          <a className="view-all-link" onClick={() => navigate('/registrations')}>View All Registrations →</a>
        </div>
      </div>
    </div>
  );
}