import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, StudentResponse } from '../types';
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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-value">{stats.students_pending}</div>
          <div className="stat-label">Pending Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?status=pending_review')}>
          <div className="stat-value">{stats.documents_pending_review}</div>
          <div className="stat-label">Documents Pending Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orientation?status=scheduled')}>
          <div className="stat-value">{stats.upcoming_sessions}</div>
          <div className="stat-label">Upcoming Sessions</div>
        </div>
      </div>
      <div className="card">
        <h2 className="section-title">Status Breakdown</h2>
        <div className="stats-grid">
          <div><span className="pill pill-pending">Pending</span> {stats.status_breakdown.pending}</div>
          <div><span className="pill pill-documents_submitted">Docs Submitted</span> {stats.status_breakdown.documents_submitted}</div>
          <div><span className="pill pill-orientation_scheduled">Orientation Scheduled</span> {stats.status_breakdown.orientation_scheduled}</div>
          <div><span className="pill pill-completed">Completed</span> {stats.status_breakdown.completed}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="section-title">Recent Registrations</h2>
        {stats.recent_registrations.length === 0 ? (
          <div className="empty-state">No recent registrations</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Student #</th><th>Name</th><th>Email</th><th>Program</th><th>Status</th></tr>
              </thead>
              <tbody>
                {stats.recent_registrations.map((s: StudentResponse) => (
                  <tr key={s.id} className="clickable" onClick={() => navigate(`/students/${s.id}`)}>
                    <td>{s.student_number}</td>
                    <td>{s.first_name} {s.last_name}</td>
                    <td>{s.email}</td>
                    <td>{s.program}</td>
                    <td><span className={`pill pill-${s.status}`}>{s.status.replace(/_/g, ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}