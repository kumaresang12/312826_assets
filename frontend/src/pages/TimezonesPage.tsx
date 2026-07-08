import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import { get_timezones } from '../api-client';
import type { TimezoneResponse, TimezoneListParams } from '../types';

function TimezonesPage() {
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [filters, setFilters] = useState<TimezoneListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTimezones = async (params: TimezoneListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_timezones(params);
      setTimezones(response.timezones);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimezones(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof TimezoneListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const columns = [
    {
      key: 'name' as keyof TimezoneResponse,
      header: 'Name'
    },
    {
      key: 'region' as keyof TimezoneResponse,
      header: 'Region'
    },
    {
      key: 'offset' as keyof TimezoneResponse,
      header: 'UTC Offset'
    },
    {
      key: 'dst_active' as keyof TimezoneResponse,
      header: 'DST Active',
      render: (value: TimezoneResponse[keyof TimezoneResponse], row: TimezoneResponse) => (
        <span className={`status-pill ${value ? 'status-active' : 'status-pending'}`}>
          {value ? 'Yes' : 'No'}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Available Timezones</h1>
        <p className="page-subtitle">Browse all supported timezones</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search timezone names..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Region</label>
          <input
            type="text"
            className="input"
            placeholder="Filter by region..."
            value={filters.region || ''}
            onChange={(e) => handleFilterChange('region', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="loading">Loading timezones...</div>}
      {!loading && <DataTable data={timezones} columns={columns} />}
    </div>
  );
}

export default TimezonesPage;