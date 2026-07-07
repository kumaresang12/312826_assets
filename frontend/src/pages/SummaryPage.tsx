import React, { useState, useEffect } from 'react';
import { get_attendance_summary } from '../api-client';
import type { AttendanceSummary } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function SummaryPage() {
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [period, setPeriod] = useState<string>('current_month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const studentId = localStorage.getItem('student_id') || '';

  const loadSummary = async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_attendance_summary(studentId, period);
      setSummary(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [period, studentId]);

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (error) {
    return (
      <div>
        <h1 className="page-title">Attendance Summary</h1>
        <div className="card" style={{ color: 'var(--error)' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div>
        <h1 className="page-title">Attendance Summary</h1>
        <div className="empty-state">No summary data available</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="page-title">Attendance Summary</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>
          Refresh
        </button>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label className="form-label">Period</label>
        <select
          className="select"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          style={{ maxWidth: '200px' }}
        >
          {PERIOD_OPTIONS.map(option => (
            <option key={option} value={option}>
              {option.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </option>
          ))}
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.total_days}</div>
          <div className="stat-label">Total Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.present_days}</div>
          <div className="stat-label">Present Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.absent_days}</div>
          <div className="stat-label">Absent Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.late_days}</div>
          <div className="stat-label">Late Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.excused_days}</div>
          <div className="stat-label">Excused Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.early_departure_days}</div>
          <div className="stat-label">Early Departure Days</div>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-value" style={{ color: summary.attendance_rate >= 90 ? 'var(--success)' : summary.attendance_rate >= 80 ? 'var(--warning)' : 'var(--error)' }}>
            {summary.attendance_rate.toFixed(1)}%
          </div>
          <div className="stat-label">Attendance Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: summary.punctuality_rate >= 90 ? 'var(--success)' : summary.punctuality_rate >= 80 ? 'var(--warning)' : 'var(--error)' }}>
            {summary.punctuality_rate.toFixed(1)}%
          </div>
          <div className="stat-label">Punctuality Rate</div>
        </div>
        {summary.avg_minutes_late && (
          <div className="stat-card">
            <div className="stat-value" style={{ color: summary.avg_minutes_late <= 5 ? 'var(--success)' : summary.avg_minutes_late <= 15 ? 'var(--warning)' : 'var(--error)' }}>
              {summary.avg_minutes_late.toFixed(1)} min
            </div>
            <div className="stat-label">Avg Minutes Late</div>
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Performance Indicators</h3>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: summary.attendance_rate >= 90 ? '#dcfce7' : summary.attendance_rate >= 80 ? '#fef3c7' : '#fee2e2', borderRadius: 'var(--border-radius)' }}>
            <span>Attendance Rate</span>
            <span style={{ fontWeight: '600' }}>
              {summary.attendance_rate >= 90 ? 'Excellent' : summary.attendance_rate >= 80 ? 'Good' : 'Needs Improvement'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: summary.punctuality_rate >= 90 ? '#dcfce7' : summary.punctuality_rate >= 80 ? '#fef3c7' : '#fee2e2', borderRadius: 'var(--border-radius)' }}>
            <span>Punctuality Rate</span>
            <span style={{ fontWeight: '600' }}>
              {summary.punctuality_rate >= 90 ? 'Excellent' : summary.punctuality_rate >= 80 ? 'Good' : 'Needs Improvement'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}