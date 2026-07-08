import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_migrations, get_packages } from '../api-client';
import { MIGRATION_STATUS_OPTIONS } from '../types';
import type { MigrationResponse, MigrationListParams, PackageResponse } from '../types';

export default function MigrationsPage() {
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [packages, setPackages] = useState<PackageResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const [filters, setFilters] = useState<MigrationListParams>({
    page: 1,
    page_size: 20
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [migrationsResponse, packagesResponse] = await Promise.all([
        get_migrations(filters),
        get_packages()
      ]);
      setMigrations(migrationsResponse.items);
      setPackages(packagesResponse.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof MigrationListParams, value: string) => {
    setFilters({ ...filters, [key]: value || undefined, page: 1 });
  };

  const getStatusBadge = (status: string) => (
    <span className={`badge badge-${status}`}>{status}</span>
  );

  const renderProgress = (migration: MigrationResponse) => {
    const percent = migration.progress_percent || 0;
    return (
      <div style={{ minWidth: '120px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '2px' }}>
          <span>{Math.round(percent)}%</span>
          <span>{migration.files_completed}/{migration.files_total}</span>
        </div>
        <div className="progress-bar" style={{ height: '4px' }}>
          <div 
            className="progress-fill" 
            style={{ 
              width: `${percent}%`,
              backgroundColor: migration.status === 'failed' ? 'var(--danger)' : 
                             migration.status === 'completed' ? 'var(--success)' : 'var(--info)'
            }}
          />
        </div>
      </div>
    );
  };

  const columns: Column<MigrationResponse>[] = [
    { key: 'package_name', header: 'Package', render: (value) => value || '-' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(value as string) },
    { key: 'progress_percent', header: 'Progress', render: (_, row) => renderProgress(row) },
    { key: 'files_total', header: 'Total Files' },
    { key: 'files_completed', header: 'Completed' },
    { key: 'started_at', header: 'Started', render: (value) => new Date(value as string).toLocaleDateString() },
    { key: 'completed_at', header: 'Completed', render: (value) => value ? new Date(value as string).toLocaleDateString() : '-' }
  ];

  if (loading) return <div className="loading">Loading migrations...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Package</label>
          <select 
            className="form-input" 
            value={filters.package_id || ''} 
            onChange={(e) => handleFilterChange('package_id', e.target.value)}
          >
            <option value="">All Packages</option>
            {packages.map(pkg => (
              <option key={pkg.id} value={pkg.id}>{pkg.name}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-input" 
            value={filters.status || ''} 
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {MIGRATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={migrations} 
        columns={columns}
        actions={(migration) => (
          <div className="actions">
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/migrations/${migration.id}`)}>
              View Details
            </button>
          </div>
        )}
      />
    </div>
  );
}