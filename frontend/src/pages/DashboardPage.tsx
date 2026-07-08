import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_services } from '../api-client';
import type { ServiceResponse } from '../types';

function DashboardPage() {
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await get_services();
        setServices(response.results);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  const statusCounts = {
    pending: services.filter(s => s.status === 'pending').length,
    in_progress: services.filter(s => s.status === 'in_progress').length,
    completed: services.filter(s => s.status === 'completed').length,
    failed: services.filter(s => s.status === 'failed').length,
  };

  const complexityCounts = {
    low: services.filter(s => s.complexity === 'low').length,
    medium: services.filter(s => s.complexity === 'medium').length,
    high: services.filter(s => s.complexity === 'high').length,
  };

  const avgProgress = services.length > 0 
    ? Math.round(services.reduce((sum, s) => sum + s.progress_percentage, 0) / services.length)
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <p className="page-description">Overview of Java to Django service migrations</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{services.length}</div>
          <div className="stat-label">Total Services</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/services?status=pending')}>
          <div className="stat-value">{statusCounts.pending}</div>
          <div className="stat-label">Pending</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/services?status=in_progress')}>
          <div className="stat-value">{statusCounts.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/services?status=completed')}>
          <div className="stat-value">{statusCounts.completed}</div>
          <div className="stat-label">Completed</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/services?status=failed')}>
          <div className="stat-value">{statusCounts.failed}</div>
          <div className="stat-label">Failed</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{avgProgress}%</div>
          <div className="stat-label">Avg Progress</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Complexity Breakdown</h2>
        </div>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/services?complexity=low')}>
            <div className="stat-value">{complexityCounts.low}</div>
            <div className="stat-label">Low Complexity</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/services?complexity=medium')}>
            <div className="stat-value">{complexityCounts.medium}</div>
            <div className="stat-label">Medium Complexity</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/services?complexity=high')}>
            <div className="stat-value">{complexityCounts.high}</div>
            <div className="stat-label">High Complexity</div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: '2rem' }}>
        <button className="btn btn-primary" onClick={() => navigate('/services')}>
          View All Services
        </button>
      </div>
    </div>
  );
}

export default DashboardPage;