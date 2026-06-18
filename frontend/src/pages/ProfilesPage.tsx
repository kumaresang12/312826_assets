import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_profiles, delete_profile, review_profile } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { SUBMISSION_STATUS_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import type { ProfileResponse, ProfileListParams, SubmissionStatus, EnrollmentStatus } from '../types';
export default function ProfilesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profiles, setProfiles] = useState<ProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProfileListParams>({
    search: searchParams.get('search') || '',
    submission_status: (searchParams.get('submission_status') as SubmissionStatus) || undefined,
    enrollment_status: (searchParams.get('enrollment_status') as EnrollmentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const loadProfiles = async (params: ProfileListParams) => {
    setLoading(true);
    try {
      const res = await list_profiles(params);
      setProfiles(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProfiles(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
      setSearchParams((p) => { value ? p.set('search', value) : p.delete('search'); return p; });
    }, 300);
    setDebounce(timer);
  };
  const handleSubmissionStatusChange = (value: string) => {
    setFilters((f) => ({ ...f, submission_status: value as SubmissionStatus || undefined, page: 1 }));
    setSearchParams((p) => { value ? p.set('submission_status', value) : p.delete('submission_status'); return p; });
  };
  const handleEnrollmentStatusChange = (value: string) => {
    setFilters((f) => ({ ...f, enrollment_status: value as EnrollmentStatus || undefined, page: 1 }));
    setSearchParams((p) => { value ? p.set('enrollment_status', value) : p.delete('enrollment_status'); return p; });
  };
  const handleQuickReview = async (id: string, decision: 'approved' | 'rejected') => {
    setReviewingId(id);
    try {
      await review_profile(id, decision);
      setToast(`Profile ${decision}`);
      loadProfiles(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setReviewingId(null);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this profile?')) return;
    try {
      await delete_profile(id);
      setToast('Profile deleted successfully');
      loadProfiles(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: SubmissionStatus) => {
    const cls = status === 'draft' ? 'pill-gray' : status === 'submitted' ? 'pill-blue' : status === 'approved' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<ProfileResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'degree_program', header: 'Degree Program', render: (v) => v || '-' },
    { key: 'major', header: 'Major', render: (v) => v || '-' },
    { key: 'enrollment_status', header: 'Enrollment', render: (v) => v ? String(v).replace('_', ' ') : '-' },
    { key: 'submission_status', header: 'Status', render: (v) => getStatusPill(v as SubmissionStatus) },
    { key: 'submitted_at', header: 'Submitted', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profiles ({total})</h1>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="input input-search"
          placeholder="Search by name..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="select" value={filters.submission_status || ''} onChange={(e) => handleSubmissionStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {SUBMISSION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.enrollment_status || ''} onChange={(e) => handleEnrollmentStatusChange(e.target.value)}>
          <option value="">All Enrollment</option>
          {ENROLLMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable
            data={profiles}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                <button className="icon-btn" onClick={() => navigate(`/profiles/${row.id}`)} title="View">👁️</button>
                {row.submission_status === 'submitted' && (
                  <>
                    <button className="icon-btn" onClick={() => handleQuickReview(row.id, 'approved')} disabled={reviewingId === row.id} title="Approve">✅</button>
                    <button className="icon-btn" onClick={() => handleQuickReview(row.id, 'rejected')} disabled={reviewingId === row.id} title="Reject">❌</button>
                  </>
                )}
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}