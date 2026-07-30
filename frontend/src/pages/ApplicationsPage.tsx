import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, get_current_user } from '../api-client';
import type { ApplicationDetailResponse, ApplicationListParams, UserResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [applications, setApplications] = useState<ApplicationDetailResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: (searchParams.get('status') as ApplicationListParams['status']) || undefined,
    search: '', page: 1, page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const u = await get_current_user();
        setUser(u);
      } catch { /* ignore */ }
    };
    loadUser();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters.status, filters.page, filters.page_size]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => loadData(), 300);
    setDebounce(timeout);
    return () => { if (debounce) clearTimeout(debounce); };
  }, [filters.search]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_applications(filters);
      setApplications(res.items);
      setTotal(res.total);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };
  const getStatusPill = (status: string) => {
    const cls: Record<string, string> = {
      DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
      APPROVED: 'pill-green', REJECTED: 'pill-red'
    };
    return <span className={`pill ${cls[status] || 'pill-gray'}`}>{status}</span>;
  };
  const isAdmin = user?.role === 'ADMIN';
  const adminColumns: Column<ApplicationDetailResponse>[] = [
    { key: 'user', header: 'Student Name', render: (_, r) => r.user.name },
    { key: 'user_id', header: 'Email', render: (_, r) => r.user.email },
    { key: 'course', header: 'Course', render: (_, r) => r.course.name },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'submitted_at', header: 'Submitted', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${r.id}`)}>View</button>
    )}
  ];
  const studentColumns: Column<ApplicationDetailResponse>[] = [
    { key: 'course', header: 'Course', render: (_, r) => r.course.name },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'submitted_at', header: 'Submitted', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${r.id}`)}>
        {r.status === 'DRAFT' ? 'Continue' : 'View'}
      </button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1>{isAdmin ? 'All Applications' : 'My Applications'}</h1>
      </div>
      <div className="card">
        <div className="filters">
          {isAdmin && (
            <input type="text" placeholder="Search by name or email..." value={filters.search || ''}
              onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          )}
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationListParams['status'] || undefined, page: 1 })}>
            <option value="">All Status</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={applications} columns={isAdmin ? adminColumns : studentColumns} keyField="id" loading={loading}
          emptyMessage={isAdmin ? 'No applications found' : 'No applications yet. Browse courses to apply.'} />
        {total > filters.page_size! && (
          <div className="pagination">
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page! - 1 })}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters({ ...filters, page: filters.page! + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}