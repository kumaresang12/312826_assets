import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_migration_phases, get_services, get_deployments } from '../api-client';
import type { MigrationPhaseResponse, ServiceResponse, DeploymentResponse } from '../types';

interface DashboardStats {
  totalPhases: number;
  phasesByStatus: Record<string, number>;
  totalServices: number;
  servicesByStatus: Record<string, number>;
  totalDeployments: number;
  deploymentsByStatus: Record<string, number>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [phasesRes, servicesRes, deploymentsRes] = await Promise.all([
        get_migration_phases({ page_size: 1000 }),
        get_services({ page_size: 1000 }),
        get_deployments({ page_size: 1000 })
      ]);

      const phases = phasesRes.items;
      const services = servicesRes.items;
      const deployments = deploymentsRes.items;

      const phasesByStatus = phases.reduce((acc, phase) => {
        acc[phase.status] = (acc[phase.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const servicesByStatus = services.reduce((acc, service) => {
        acc[service.migration_status] = (acc[service.migration_status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const deploymentsByStatus = deployments.reduce((acc, deployment) => {
        acc[deployment.status] = (acc[deployment.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      setStats({
        totalPhases: phases.length,
        phasesByStatus,
        totalServices: services.length,
        servicesByStatus,
        totalDeployments: deployments.length,
        deploymentsByStatus
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-primary" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/phases')}>
          <div className="stat-value">{stats.totalPhases}</div>
          <div className="stat-label">Total Migration Phases</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/phases?status=planning')}>
          <div className="stat-value">{stats.phasesByStatus.planning || 0}</div>
          <div className="stat-label">Phases in Planning</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/phases?status=in_progress')}>
          <div className="stat-value">{stats.phasesByStatus.in_progress || 0}</div>
          <div className="stat-label">Phases in Progress</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/phases?status=completed')}>
          <div className="stat-value">{stats.phasesByStatus.completed || 0}</div>
          <div className="stat-label">Completed Phases</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.totalServices}</div>
          <div className="stat-label">Total Services</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-value">{stats.totalDeployments}</div>
          <div className="stat-label">Total Deployments</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Migration Overview</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div>
              <h4>Phase Status Distribution</h4>
              <div style={{ marginTop: '1rem' }}>
                {Object.entries(stats.phasesByStatus).map(([status, count]) => (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span className={`badge badge-${status}`}>{status}</span>
                    <span>{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4>Service Migration Status</h4>
              <div style={{ marginTop: '1rem' }}>
                {Object.entries(stats.servicesByStatus).map(([status, count]) => (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span className={`badge badge-${status}`}>{status}</span>
                    <span>{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4>Deployment Status</h4>
              <div style={{ marginTop: '1rem' }}>
                {Object.entries(stats.deploymentsByStatus).map(([status, count]) => (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span className={`badge badge-${status}`}>{status}</span>
                    <span>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}