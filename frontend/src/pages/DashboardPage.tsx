import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_services, get_endpoints, get_test_results } from '../api-client'
import type { ServiceListResponse, EndpointListResponse, TestResultListResponse } from '../types'

function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalServices: 0,
    totalEndpoints: 0,
    totalTests: 0,
    failedTests: 0,
    migrationProgress: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const [services, endpoints, tests] = await Promise.all([
          get_services(),
          get_endpoints(),
          get_test_results(),
        ]);

        const totalJavaEndpoints = services.results.reduce((sum, s) => sum + s.java_endpoints, 0);
        const totalMigratedEndpoints = services.results.reduce((sum, s) => sum + s.migrated_endpoints, 0);
        const migrationProgress = totalJavaEndpoints > 0 ? Math.round((totalMigratedEndpoints / totalJavaEndpoints) * 100) : 0;
        
        const failedTests = tests.results.filter(t => t.status === 'failed').length;

        setStats({
          totalServices: services.results.length,
          totalEndpoints: endpoints.results.length,
          totalTests: tests.results.length,
          failedTests,
          migrationProgress,
        });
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
          <p className="page-description">Migration overview and statistics</p>
        </div>
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-description">Migration overview and statistics</p>
        </div>
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Migration overview and statistics</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-label">Total Services</div>
          <div className="stat-value">{stats.totalServices}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/endpoints')}>
          <div className="stat-label">Total Endpoints</div>
          <div className="stat-value">{stats.totalEndpoints}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/test-results')}>
          <div className="stat-label">Test Results</div>
          <div className="stat-value">{stats.totalTests}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/test-results?status=failed')}>
          <div className="stat-label">Failed Tests</div>
          <div className="stat-value">{stats.failedTests}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Migration Progress</h2>
        </div>
        <div className="card-content">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${stats.migrationProgress}%` }}></div>
          </div>
          <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            {stats.migrationProgress}% of endpoints migrated
          </p>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;