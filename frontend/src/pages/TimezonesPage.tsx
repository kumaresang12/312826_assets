import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_timezones } from '../api-client';
import type { TimezoneInfo, TimezoneListParams, Region } from '../types';
import { REGION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TimezonesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [timezones, setTimezones] = useState<TimezoneInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<TimezoneListParams>({});
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await list_timezones(filters);
      setTimezones(res.timezones);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const columns: Column<TimezoneInfo>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (v, row) => `${String(v)} (${row.utc_offset})`,
    },
    { key: 'region', header: 'Region' },
    { key: 'utc_offset', header: 'UTC Offset' },
    {
      key: 'has_dst',
      header: 'DST',
      render: (v) => (
        <span className={`pill ${v ? 'pill-blue' : 'pill-gray'}`}>
          {v ? 'Yes' : 'No'}
        </span>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Time Zones</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="search"
            placeholder="Search time zones..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Region</label>
          <select
            value={filters.region || ''}
            onChange={(e) => setFilters((f) => ({ ...f, region: (e.target.value as Region) || undefined }))}
          >
            <option value="">All Regions</option>
            {REGION_OPTIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : timezones.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🌍</div>
            <div className="empty-title">No time zones found</div>
            <p className="empty-text">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Showing {timezones.length} of {total} time zones
            </div>
            <DataTable
              data={timezones}
              columns={columns}
              keyField="name"
              onRowClick={(row) => navigate(`/timezones/${encodeURIComponent(row.name)}`)}
            />
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}