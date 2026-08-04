import React, { useState, useEffect } from 'react'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStatsResponse, AttendanceResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const attendanceColumns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
      )
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        <button onClick={loadStats} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of school attendance system</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats?.total_students || 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_classes || 0}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.attendance_rate?.toFixed(1) || 0}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
      </div>

      {stats?.recent_attendance && stats.recent_attendance.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Attendance</h2>
            <button onClick={loadStats} className="btn btn-secondary btn-sm">
              Refresh
            </button>
          </div>
          <div className="card-content">
            <DataTable
              data={stats.recent_attendance}
              columns={attendanceColumns}
              emptyMessage="No recent attendance records"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;