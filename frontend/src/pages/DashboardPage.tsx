import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_current_status, get_checkins } from '../api-client';
import type { DashboardStats, CurrentStatusResponse, CheckinListResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [currentStatus, setCurrentStatus] = useState<CurrentStatusResponse[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<CheckinListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, statusData, checkinsData] = await Promise.all([
        get_dashboard_stats(),
        get_current_status(),
        get_checkins({ page: 1, page_size: 10, sort_by: 'checkin_time', order: 'desc' })
      ]);
      setStats(statsData);
      setCurrentStatus(statusData);
      setRecentCheckins(checkinsData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatCardClick = (type: string) => {
    if (type === 'current') {
      navigate('/checkins?status=checked_in');
    } else if (type === 'today') {
      const today = new Date().toISOString().split('T')[0];
      navigate(`/checkins?date_from=${today}&date_to=${today}`);
    }
  };

  const checkinColumns: Column<CurrentStatusResponse>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (_, row) => `${row.student.first_name} ${row.student.last_name}`
    },
    {
      key: 'checkin_time',
      header: 'Check-in Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'duration_minutes',
      header: 'Duration (minutes)'
    }
  ];

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="card"><p>Error: {error}</p></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of student attendance</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatCardClick('current')}>
          <div className="stat-value">{stats?.current_checked_in || 0}</div>
          <div className="stat-label">Currently Checked In</div>
        </div>
        <div className="stat-card" onClick={() => handleStatCardClick('today')}>
          <div className="stat-value">{stats?.total_today || 0}</div>
          <div className="stat-label">Total Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_students || 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        {stats?.average_session_duration && (
          <div className="stat-card">
            <div className="stat-value">{stats.average_session_duration}</div>
            <div className="stat-label">Avg Session (min)</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">Currently Checked In</div>
        {currentStatus.length === 0 ? (
          <div className="empty-state">No students currently checked in</div>
        ) : (
          <DataTable data={currentStatus} columns={checkinColumns} />
        )}
      </div>

      <div className="card">
        <div className="card-title">Recent Check-ins</div>
        {recentCheckins?.data.length === 0 ? (
          <div className="empty-state">No recent check-ins</div>
        ) : (
          <DataTable 
            data={recentCheckins?.data || []} 
            columns={[
              { key: 'student_name', header: 'Student' },
              { 
                key: 'checkin_time', 
                header: 'Check-in Time',
                render: (value) => new Date(String(value)).toLocaleString()
              },
              {
                key: 'status',
                header: 'Status',
                render: (value) => (
                  <span className={`status-badge status-${value}`}>
                    {String(value)}
                  </span>
                )
              }
            ]}
          />
        )}
      </div>
    </div>
  );
}