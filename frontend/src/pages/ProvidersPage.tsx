import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_providers } from '../api-client';
import type { ProviderResponse, ProviderListParams } from '../types';
import { SPECIALTY_OPTIONS, PROVIDER_STATUS_OPTIONS } from '../types';

export default function ProvidersPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProviderListParams>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadProviders(filters);
  }, [filters, page]);

  const loadProviders = async (params: ProviderListParams) => {
    try {
      setLoading(true);
      const response = await get_providers({ ...params, page, page_size: 20 });
      setProviders(response.providers);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
      setPage(1);
    }, 300));
  };

  const columns: Column<ProviderResponse>[] = [
    { 
      key: 'first_name', 
      header: 'Name',
      render: (_, provider) => `${provider.title} ${provider.first_name} ${provider.last_name}`
    },
    { 
      key: 'specialty',
      header: 'Specialty',
      render: (value) => String(value).replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    },
    { key: 'license_number', header: 'License Number' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${
          value === 'active' ? 'badge-green' :
          value === 'inactive' ? 'badge-gray' : 'badge-yellow'
        }`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, provider) => (
        <button 
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/providers/${provider.id}`)}
        >
          Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input 
            type="text"
            className="form-input"
            placeholder="Search providers..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Specialty</label>
          <select 
            className="form-select"
            value={filters.specialty || ''}
            onChange={(e) => setFilters({ ...filters, specialty: e.target.value as any || undefined })}
          >
            <option value="">All specialties</option>
            {SPECIALTY_OPTIONS.map(specialty => (
              <option key={specialty} value={specialty}>
                {specialty.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
            {PROVIDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Healthcare Providers</h2>
        </div>
        <div className="card-body">
          <DataTable 
            data={providers}
            columns={columns}
            loading={loading}
            emptyMessage="No providers found"
          />
          
          {total > 20 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} providers
              </div>
              <div className="pagination-controls">
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page * 20 >= total}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}
    </div>
  );
}