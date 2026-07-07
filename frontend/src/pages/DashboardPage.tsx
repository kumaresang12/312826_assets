import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_leave_requests } from '../api-client'
import type { LeaveRequestListResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const [totalRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
        get_leave_requests({}),
        get_leave_requests({ status: ['SUBMITTED'] }),
        get_leave_requests({ status: ['APPROVED'] }),
        get_leave_requests({ status: ['REJECTED'] })
      ]);

      setStats({
        total: totalRes.total,
        pending: pendingRes.total,
        approved: approvedRes.total,
        rejected: rejectedRes.total
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatClick = (status?: string) => {
    if (status === 'pending') {
      navigate('/leave-requests?status=SUBMITTED');
    } else if (status) {
      navigate(`/leave-requests?status=${status.toUpperCase()}`);
    } else {
      navigate('/leave-requests');
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Leave management overview</p>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="stat-card">
              <div className="loading-skeleton" style={{ height: '3rem', marginBottom: '0.5rem' }} />
              <div className="loading-skeleton" style={{ height: '1rem' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Leave management overview</p>
        </div>
        <div className="card">
          <p style={{ color: 'var(--danger)' }}>Error loading dashboard: {error}</p>
          <button className="btn btn-primary" onClick={loadStats} style={{ marginTop: '1rem' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Leave management overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatClick()}>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Requests</div>
        </div>

        <div className="stat-card" onClick={() => handleStatClick('pending')}>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.pending}</div>
          <div className="stat-label">Pending Requests</div>
        </div>

        <div className="stat-card" onClick={() => handleStatClick('approved')}>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.approved}</div>
          <div className="stat-label">Approved Requests</div>
        </div>

        <div className="stat-card" onClick={() => handleStatClick('rejected')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.rejected}</div>
          <div className="stat-label">Rejected Requests</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('/leave-requests')}>
            View All Requests
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/employees')}>
            Manage Employees
          </button>
          <button className="btn btn-secondary" onClick={loadStats}>
            Refresh Data
          </button>
        </div>
      </div>
    </div>
  );
}