import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_applications } from '../api-client';
import type { ApplicationListResponse } from '../types';

interface DashboardStats {
  total: number;
  draft: number;
  submitted: number;
  under_review: number;
  approved: number;
  rejected: number;
}

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_applications({ page_size: 1000 });
      const applications = response.applications;
      
      const newStats: DashboardStats = {
        total: applications.length,
        draft: applications.filter(app => app.status === 'draft').length,
        submitted: applications.filter(app => app.status === 'submitted').length,
        under_review: applications.filter(app => app.status === 'under_review').length,
        approved: applications.filter(app => app.status === 'approved').length,
        rejected: applications.filter(app => app.status === 'rejected').length,
      };
      
      setStats(newStats);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleStatClick = (status: string) => {
    if (status === 'total') {
      navigate('/applications');
    } else {
      navigate(`/applications?status=${status}`);
    }
  };

  const handleRefresh = () => {
    loadStats();
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-outline" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatClick('total')}>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('draft')}>
          <div className="stat-value">{stats?.draft || 0}</div>
          <div className="stat-label">Draft</div>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('submitted')}>
          <div className="stat-value">{stats?.submitted || 0}</div>
          <div className="stat-label">Submitted</div>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('under_review')}>
          <div className="stat-value">{stats?.under_review || 0}</div>
          <div className="stat-label">Under Review</div>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('approved')}>
          <div className="stat-value">{stats?.approved || 0}</div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('rejected')}>
          <div className="stat-value">{stats?.rejected || 0}</div>
          <div className="stat-label">Rejected</div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;