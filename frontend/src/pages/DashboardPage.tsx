import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-icon">⚠️</div>
            <div className="empty-title">Error loading dashboard</div>
            <div className="empty-text">{error}</div>
            <button className="btn btn-primary" onClick={loadStats} style={{ marginTop: '16px' }}>Retry</button>
          </div>
        </div>
      </div>
    );
  }
  if (!stats) return null;
  const gradeData = Object.entries(stats.students_by_grade || {}).sort((a, b) => {
    const order = ['pre_k', 'k', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
    return order.indexOf(a[0]) - order.indexOf(b[0]);
  });
  const maxGradeCount = Math.max(...gradeData.map(([, v]) => v), 1);
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <button className="btn btn-secondary" onClick={loadStats}>
          🔄 Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon primary">👨‍🎓</div>
          <div className="stat-value">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-icon success">✓</div>
          <div className="stat-value">{stats.active_students}</div>
          <div className="stat-label">Active Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/import?status=pending')}>
          <div className="stat-icon warning">📥</div>
          <div className="stat-value">{stats.pending_imports}</div>
          <div className="stat-label">Pending Imports</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">📝</div>
          <div className="stat-value">{stats.recent_enrollments}</div>
          <div className="stat-label">Recent Enrollments (30d)</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">🔄</div>
          <div className="stat-value">{stats.recent_updates}</div>
          <div className="stat-label">Recent Updates (7d)</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Students by Status</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {Object.entries(stats.students_by_status || {}).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={`pill ${getStatusPillClass(status)}`} style={{ minWidth: '100px', justifyContent: 'center' }}>
                    {formatLabel(status)}
                  </span>
                  <div style={{ flex: 1, height: '8px', background: 'var(--color-bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${(count / stats.total_students) * 100}%`,
                      height: '100%',
                      background: getStatusColor(status),
                      borderRadius: '4px'
                    }} />
                  </div>
                  <span style={{ minWidth: '40px', textAlign: 'right', fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Students by Ethnicity</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {Object.entries(stats.students_by_ethnicity || {}).map(([eth, count]) => (
                <div key={eth} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ minWidth: '140px', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                    {formatLabel(eth)}
                  </span>
                  <div style={{ flex: 1, height: '8px', background: 'var(--color-bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${(count / stats.total_students) * 100}%`,
                      height: '100%',
                      background: 'var(--color-primary)',
                      borderRadius: '4px'
                    }} />
                  </div>
                  <span style={{ minWidth: '40px', textAlign: 'right', fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="card chart-container">
        <div className="card-header">
          <h3 className="card-title">Students by Grade Level</h3>
        </div>
        <div className="chart-bars">
          {gradeData.map(([grade, count]) => (
            <div key={grade} className="chart-bar">
              <div className="chart-bar-value">{count}</div>
              <div className="chart-bar-fill" style={{ height: `${(count / maxGradeCount) * 100}%` }} />
              <div className="chart-bar-label">{formatLabel(grade)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'active': return 'pill-success';
    case 'inactive': return 'pill-gray';
    case 'transferred': return 'pill-info';
    case 'graduated': return 'pill-purple';
    case 'withdrawn': return 'pill-danger';
    default: return 'pill-gray';
  }
}
function getStatusColor(status: string): string {
  switch (status) {
    case 'active': return 'var(--color-success)';
    case 'inactive': return 'var(--color-gray)';
    case 'transferred': return 'var(--color-info)';
    case 'graduated': return 'var(--color-purple)';
    case 'withdrawn': return 'var(--color-danger)';
    default: return 'var(--color-gray)';
  }
}
function formatLabel(str: string): string {
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
export default DashboardPage;