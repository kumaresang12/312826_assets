import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_profiles_for_review } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentProfileResponse, ProfileListParams, ProfileStatus } from '../types';
export default function ApprovePage() {
  const [profiles, setProfiles] = useState<StudentProfileResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<ProfileListParams>({
    status: searchParams.get('status') || '',
    search: '',
    submitted_from: '',
    submitted_to: '',
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: ProfileListParams) => {
    setLoading(true);
    try {
      const data = await list_profiles_for_review(params);
      setProfiles(data.items || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setTotalPages(data.total_pages || 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(timeout);
  };
  const handleFilterChange = (key: keyof ProfileListParams, value: string) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    if (key === 'status') {
      if (value) setSearchParams({ status: value });
      else setSearchParams({});
    }
  };
  const statusPillClass = (status: ProfileStatus | undefined) => {
    if (status === 'DRAFT') return 'pill pill-gray';
    if (status === 'PENDING_REVIEW') return 'pill pill-yellow';
    if (status === 'APPROVED') return 'pill pill-green';
    if (status === 'REJECTED') return 'pill pill-red';
    return 'pill pill-gray';
  };
  const columns: Column<StudentProfileResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name || ''} ${row.last_name || ''}`
    },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={statusPillClass(val as ProfileStatus)}>{String(val || '').replace('_', ' ')}</span>
    },
    {
      key: 'submitted_at',
      header: 'Submitted At',
      render: (val) => val ? new Date(String(val)).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/profiles/${row.id}`); }}>
          View
        </button>
      )
    }
  ];
  return (
    <div>
      <div className="filters">
        <input
          type="text"
          className="form-input filter-input"
          placeholder="Search by name or email..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="form-select filter-input"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <input
          type="date"
          className="form-input filter-input"
          placeholder="From date"
          value={filters.submitted_from || ''}
          onChange={(e) => handleFilterChange('submitted_from', e.target.value)}
        />
        <input
          type="date"
          className="form-input filter-input"
          placeholder="To date"
          value={filters.submitted_to || ''}
          onChange={(e) => handleFilterChange('submitted_to', e.target.value)}
        />
      </div>
      {error && <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading profiles...</div>
        ) : profiles.length === 0 ? (
          <div className="empty-state">No profiles found</div>
        ) : (
          <DataTable<StudentProfileResponse>
            data={profiles}
            columns={columns}
            onRowClick={(row) => navigate(`/admin/profiles/${row.id}`)}
          />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            disabled={page === 1}
            onClick={() => setFilters({ ...filters, page: page - 1 })}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {totalPages} ({total} total)
          </span>
          <button
            className="pagination-btn"
            disabled={page === totalPages}
            onClick={() => setFilters({ ...filters, page: page + 1 })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}