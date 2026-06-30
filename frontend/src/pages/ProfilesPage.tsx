import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_profiles } from '../api-client';
import type { ProfileResponse, ProfileListParams, ProfileStatus, EducationLevel } from '../types';
import { PROFILE_STATUS_OPTIONS, EDUCATION_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProfilesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [profiles, setProfiles] = useState<ProfileResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as ProfileStatus | null;
  const [filters, setFilters] = useState<ProfileListParams>({
    search: '',
    status: initialStatus || undefined,
    country: '',
    education_level: undefined,
    page: 1,
    page_size: 20
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProfiles = async (params: ProfileListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_profiles(params);
      setProfiles(response.items);
      setTotal(response.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProfiles(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCountryChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, country: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const columns: Column<ProfileResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'country', header: 'Country' },
    {
      key: 'education_level', header: 'Education Level',
      render: (val) => val ? String(val).replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) : '-'
    },
    {
      key: 'status', header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    {
      key: 'created_at', header: 'Created',
      render: (val) => new Date(String(val)).toLocaleDateString()
    }
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Students</h1>
      {error && <div className="card" style={{ marginBottom: '1rem', color: 'var(--danger)' }}>Error: {error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="form-input" placeholder="Search by name..."
            onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="form-select" value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as ProfileStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {PROFILE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Country</label>
          <input type="text" className="form-input" placeholder="Filter by country..."
            onChange={e => handleCountryChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Education Level</label>
          <select className="form-select" value={filters.education_level || ''}
            onChange={e => setFilters({ ...filters, education_level: e.target.value as EducationLevel || undefined, page: 1 })}>
            <option value="">All</option>
            {EDUCATION_LEVEL_OPTIONS.map(l => (
              <option key={l} value={l}>{l.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        </div>
      </div>
      <DataTable<ProfileResponse>
        data={profiles}
        columns={columns}
        loading={loading}
        onRowClick={(row) => navigate(`/students/${row.id}`)}
      />
      {!loading && profiles.length > 0 && (
        <div className="pagination">
          <span className="pagination-info">
            Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} to{' '}
            {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total}
          </span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm"
              disabled={(filters.page || 1) <= 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>
              Previous
            </button>
            <button className="btn btn-secondary btn-sm"
              disabled={(filters.page || 1) >= totalPages}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}