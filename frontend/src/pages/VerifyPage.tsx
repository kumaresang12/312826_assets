import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const DashboardPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalApplications: 0,
    pendingReview: 0,
    approved: 0,
    rejected: 0,
  });

  useEffect(() => {
    // Mock stats - in a real app, this would call a dashboard API endpoint
    setStats({
      totalApplications: 156,
      pendingReview: 23,
      approved: 89,
      rejected: 12,
    });
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of loan application management system</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.totalApplications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats.pendingReview}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved</div>
          <div className="stat-value">{stats.approved}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected</div>
          <div className="stat-value">{stats.rejected}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Quick Actions</h2>
        </div>
        <div className="card-content">
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/applications')}
            >
              View All Applications
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/borrowers')}
            >
              Manage Borrowers
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/documents')}
            >
              Review Documents
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/loan-officers')}
            >
              Manage Officers
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;