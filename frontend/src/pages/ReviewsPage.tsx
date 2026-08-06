import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_reviews, list_users, assign_review } from '../api-client';
import type { ReviewResponse, ReviewListParams, UserResponse } from '../types';
import { REVIEW_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ReviewsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReviewListParams>({
    status: (searchParams.get('status') as ReviewListParams['status']) || undefined
  });
  const [assigning, setAssigning] = useState<string | null>(null);

  const load = async (params: ReviewListParams) => {
    setLoading(true);
    try {
      const [reviewData, userData] = await Promise.all([
        list_reviews(params),
        list_users({ role: 'underwriter', is_active: true })
      ]);
      setReviews(reviewData.items);
      setUsers(userData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleAssign = async (reviewId: string, reviewerId: string) => {
    setAssigning(reviewId);
    try {
      const updated = await assign_review(reviewId, reviewerId);
      setReviews(r => r.map(rev => rev.id === reviewId ? updated : rev));
      setToast('Review assigned');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAssigning(null);
    }
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const getPriorityPill = (priority: string) => {
    const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${map[priority] || 'pill-gray'}`}>{priority}</span>;
  };

  const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US');

  const columns: Column<ReviewResponse>[] = [
    { key: 'application', header: 'App #', render: (_, row) => row.application?.application_number || 'N/A' },
    { key: 'application', header: 'Applicant', render: (_, row) => row.application ? `${row.application.first_name} ${row.application.last_name}` : 'N/A' },
    { key: 'review_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', render: v => getPriorityPill(String(v)) },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'reviewer_name', header: 'Reviewer', render: v => (v as string) || 'Unassigned' },
    { key: 'sla_due_at', header: 'SLA Due', render: v => formatDateTime(String(v)) },
    { key: 'is_sla_breached', header: 'SLA', render: (v) => v === true ? <span className="sla-breach">⚠️ Breached</span> : <span style={{ color: 'var(--color-success)' }}>OK</span> },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Review Worklist</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ReviewListParams['status'] || undefined }))}
          >
            <option value="">All</option>
            {REVIEW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            value={filters.priority || ''}
            onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ReviewListParams['priority'] || undefined }))}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Reviewer</label>
          <select
            value={filters.reviewer_id || ''}
            onChange={e => setFilters(f => ({ ...f, reviewer_id: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading reviews...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : (
          <DataTable
            data={reviews}
            columns={columns}
            actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/reviews/${row.id}`)}>View</button>
                {row.status === 'pending' && (
                  <select
                    style={{ padding: '0.25rem', fontSize: '0.75rem' }}
                    value=""
                    onChange={e => { if (e.target.value) handleAssign(row.id, e.target.value); }}
                    disabled={assigning === row.id}
                  >
                    <option value="">{assigning === row.id ? 'Assigning...' : 'Assign'}</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                )}
              </>
            )}
          />
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}