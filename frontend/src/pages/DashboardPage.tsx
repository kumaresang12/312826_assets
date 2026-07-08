import React, { useEffect, useState } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Loading statistics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle" style={{ color: 'var(--error)' }}>
            Error loading dashboard: {error}
          </p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Student registration system overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_submissions}</div>
          <div className="stat-label">Total Submissions</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.approved_count}</div>
          <div className="stat-label">Approved Applications</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.rejected_count}</div>
          <div className="stat-label">Rejected Applications</div>
        </div>

        {stats.average_processing_days !== undefined && (
          <div className="stat-card">
            <div className="stat-value">{stats.average_processing_days.toFixed(1)}</div>
            <div className="stat-label">Avg Processing Days</div>
          </div>
        )}
      </div>

      {stats.recent_submissions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Recent Submission Activity</h3>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {stats.recent_submissions.map((item) => (
                <div 
                  key={item.date}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  <span>{new Date(item.date).toLocaleDateString()}</span>
                  <span style={{ fontWeight: '600' }}>{item.count} submissions</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}