import React, { useState, useEffect } from 'react';
import { get_attendance_trends } from '../api-client';
import type { AttendanceTrends } from '../types';

export default function TrendsPage() {
  const [trends, setTrends] = useState<AttendanceTrends | null>(null);
  const [weeks, setWeeks] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const studentId = localStorage.getItem('student_id') || '';

  const loadTrends = async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_attendance_trends(studentId, weeks);
      setTrends(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrends();
  }, [weeks, studentId]);

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (error) {
    return (
      <div>
        <h1 className="page-title">Attendance Trends</h1>
        <div className="card" style={{ color: 'var(--error)' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!trends) {
    return (
      <div>
        <h1 className="page-title">Attendance Trends</h1>
        <div className="empty-state">No trend data available</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="page-title">Attendance Trends</h1>
        <button className="btn btn-secondary" onClick={loadTrends}>
          Refresh
        </button>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label className="form-label">Time Period (weeks)</label>
        <select
          className="select"
          value={weeks}
          onChange={(e) => setWeeks(Number(e.target.value))}
          style={{ maxWidth: '200px' }}
        >
          <option value={4}>4 weeks</option>
          <option value={8}>8 weeks</option>
          <option value={12}>12 weeks</option>
          <option value={16}>16 weeks</option>
          <option value={24}>24 weeks</option>
        </select>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-value" style={{ color: trends.punctuality_index >= 90 ? 'var(--success)' : trends.punctuality_index >= 80 ? 'var(--warning)' : 'var(--error)' }}>
            {trends.punctuality_index.toFixed(1)}%
          </div>
          <div className="stat-label">Punctuality Index</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: trends.comparison.current_week_vs_previous >= 0 ? 'var(--success)' : 'var(--error)' }}>
            {trends.comparison.current_week_vs_previous >= 0 ? '+' : ''}{trends.comparison.current_week_vs_previous.toFixed(1)}%
          </div>
          <div className="stat-label">Week vs Previous</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: trends.comparison.current_month_vs_previous >= 0 ? 'var(--success)' : 'var(--error)' }}>
            {trends.comparison.current_month_vs_previous >= 0 ? '+' : ''}{trends.comparison.current_month_vs_previous.toFixed(1)}%
          </div>
          <div className="stat-label">Month vs Previous</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Weekly Attendance Trends</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Week Start</th>
                <th>Attendance Rate</th>
                <th>Late Count</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {trends.weekly_data.map((week, index) => {
                const prevWeek = trends.weekly_data[index - 1];
                const trendDirection = prevWeek 
                  ? week.attendance_rate > prevWeek.attendance_rate 
                    ? '↗' 
                    : week.attendance_rate < prevWeek.attendance_rate 
                      ? '↘' 
                      : '→'
                  : '→';
                const trendColor = trendDirection === '↗' ? 'var(--success)' : trendDirection === '↘' ? 'var(--error)' : 'var(--gray-500)';

                return (
                  <tr key={week.week_start}>
                    <td>{new Date(week.week_start).toLocaleDateString()}</td>
                    <td>
                      <span style={{ 
                        color: week.attendance_rate >= 90 ? 'var(--success)' : week.attendance_rate >= 80 ? 'var(--warning)' : 'var(--error)',
                        fontWeight: '600'
                      }}>
                        {week.attendance_rate.toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <span style={{ 
                        color: week.late_count === 0 ? 'var(--success)' : week.late_count <= 2 ? 'var(--warning)' : 'var(--error)',
                        fontWeight: '600'
                      }}>
                        {week.late_count}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: trendColor, fontSize: '1.25rem' }}>
                        {trendDirection}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Performance Summary</h3>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'var(--gray-100)', borderRadius: 'var(--border-radius)' }}>
            <strong>Best Week:</strong>{' '}
            {(() => {
              const bestWeek = trends.weekly_data.reduce((best, week) => 
                week.attendance_rate > best.attendance_rate ? week : best
              );
              return `${new Date(bestWeek.week_start).toLocaleDateString()} (${bestWeek.attendance_rate.toFixed(1)}%)`;
            })()}
          </div>
          <div style={{ padding: '1rem', backgroundColor: 'var(--gray-100)', borderRadius: 'var(--border-radius)' }}>
            <strong>Average Attendance:</strong>{' '}
            {(trends.weekly_data.reduce((sum, week) => sum + week.attendance_rate, 0) / trends.weekly_data.length).toFixed(1)}%
          </div>
          <div style={{ padding: '1rem', backgroundColor: 'var(--gray-100)', borderRadius: 'var(--border-radius)' }}>
            <strong>Total Late Days:</strong>{' '}
            {trends.weekly_data.reduce((sum, week) => sum + week.late_count, 0)}
          </div>
        </div>
      </div>
    </div>
  );
}