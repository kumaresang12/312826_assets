import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_deployments, rollback_deployment } from '../api-client';
import { DEPLOYMENT_ENVIRONMENT_OPTIONS, DEPLOYMENT_STATUS_OPTIONS } from '../types';
import type { DeploymentResponse, DeploymentListParams } from '../types';

export default function DeploymentsPage() {
  const navigate = useNavigate();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [rolling, setRolling] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_deployments(filters);
      setDeployments(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRollback = async (deployment: DeploymentResponse) => {
    if (!window.confirm('Are you sure you want to rollback this deployment?')) return;
    setRolling(deployment.id);
    try {
      const rolled = await rollback_deployment(deployment.id);
      setDeployments([rolled, ...deployments.filter(d => d.id !== deployment.id)]);
      setToast('Rollback initiated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRolling(null);
    }
  };

  const columns = [
    { key: 'version' as keyof DeploymentResponse, header: 'Version' },
    { 
      key: 'environment' as keyof DeploymentResponse, 
      header: 'Environment',
      render: (value: unknown) => (
        <span className={`status-pill env-${value}`}>{String(value)}</span>
      )
    },
    { 
      key: 'status' as keyof DeploymentResponse, 
      header: 'Status',
      render: (value: unknown) => (
        <span className={`status-pill status-${value}`}>{String(value)}</span>
      )
    },
    { key: 'replicas' as keyof DeploymentResponse, header: 'Replicas' },
    { 
      key: 'deployed_at' as keyof DeploymentResponse, 
      header: 'Deployed',
      render: (value: unknown) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'id' as keyof DeploymentResponse,
      header: 'Actions',
      render: (_: unknown, row: DeploymentResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/deployments/${row.id}`)}>
            Details
          </button>
          {row.status === 'active' && (
            <button 
              className="btn btn-sm btn-danger" 
              onClick={() => handleRollback(row)}
              disabled={rolling === row.id}
            >
              {rolling === row.id ? 'Rolling back...' : 'Rollback'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadData}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <select
            className="select"
            value={filters.environment || ''}
            onChange={(e) => setFilters({ ...filters, environment: e.target.value as any })}
          >
            <option value="">All</option>
            {DEPLOYMENT_ENVIRONMENT_OPTIONS.map(env => (
              <option key={env} value={env}>{env}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={deployments}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No deployments found."
        />
      </div>

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}