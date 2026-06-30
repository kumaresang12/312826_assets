import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_failed_submissions, retry_admissions_push } from '../api-client';
import type { FailedSubmissionItem, FailedSubmissionParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function FailedSubmissionsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<FailedSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [params, setParams] = useState<FailedSubmissionParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [retrying, setRetrying] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [params]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_failed_submissions(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(Math.ceil(data.total / data.page_size));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleRetry = async (studentId: string) => {
    setRetrying(studentId);
    try {
      const result = await retry_admissions_push(studentId);
      setToast(result.message || 'Retry initiated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRetrying(null);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const columns: Column<FailedSubmissionItem>[] = [
    { key: 'registration_number', header: 'Reg #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'attempt_count', header: 'Attempts' },
    { key: 'last_error', header: 'Last Error', render: (val) => (
      <span style={{ color: 'var(--danger)', maxWidth: '200px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(val)}
      </span>
    )},
    { key: 'last_attempt_at', header: 'Last Attempt', render: (val) => new Date(String(val)).toLocaleString() },
    { key: 'student_id', header: 'Actions', render: (val, row) => (
      <button
        className="btn btn-primary btn-sm"
        onClick={(e) => { e.stopPropagation(); handleRetry(row.student_id); }}
        disabled={retrying === row.student_id}
      >
        {retrying === row.student_id ? 'Retrying...' : '🔄 Retry'}
      </button>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Failed Submissions</h1>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>}
      {items.length === 0 && !loading ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <p>No failed submissions</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>All submissions have been processed successfully</p>
          </div>
        </div>
      ) : (
        <>
          <DataTable<FailedSubmissionItem>
            data={items}
            columns={columns}
            loading={loading}
            emptyMessage="No failed submissions"
            onRowClick={row => navigate(`/admin/students/${row.student_id}`)}
          />
          <div className="pagination">
            <button disabled={(params.page || 1) === 1} onClick={() => setParams(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>
              Previous
            </button>
            <span>Page {params.page} of {totalPages} ({total} total)</span>
            <button disabled={(params.page || 1) === totalPages || totalPages === 0} onClick={() => setParams(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}