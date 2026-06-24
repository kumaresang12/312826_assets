import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_borrowings } from '../api-client';
import type { BorrowingResponse, BorrowingListParams, BorrowingStatus, BorrowingSortBy } from '../types';
import DataTable, { Column } from '../components/DataTable';
import { BORROWING_STATUS_OPTIONS, BORROWING_SORT_OPTIONS } from '../types';
export default function BorrowingsPage() {
  const navigate = useNavigate();
  const [borrowings, setBorrowings] = useState<BorrowingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<BorrowingListParams>({
    status: undefined,
    sort_by: 'borrowed_at',
    order: 'desc',
    page: 1,
    page_size: 10
  });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_borrowings({ ...filters, page });
        setBorrowings(data.items);
        setTotal(data.total);
        setTotalPages(data.total_pages);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const columns: Column<BorrowingResponse>[] = [
    { key: 'book_title', header: 'Book Title' },
    { key: 'book_author', header: 'Author' },
    {
      key: 'borrowed_at',
      header: 'Borrowed',
      render: (val) => new Date(val as string).toLocaleDateString()
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (val) => new Date(val as string).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => (
        <span className={`pill ${val === 'active' ? 'pill-blue' : val === 'overdue' ? 'pill-red' : 'pill-gray'}`}>
          {val as string}
        </span>
      )
    },
    { key: 'renewal_count', header: 'Renewals' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/borrowings/${row.id}`); }}>
          View Details
        </button>
      )
    }
  ];
  return (
    <div>
      <h1 className="page-title">My Borrowings</h1>
      {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value as BorrowingStatus || undefined });
              setPage(1);
            }}
          >
            <option value="">All</option>
            {BORROWING_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'borrowed_at'}
            onChange={(e) => setFilters({ ...filters, sort_by: e.target.value as BorrowingSortBy })}
          >
            {BORROWING_SORT_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading borrowings...</div>
        ) : (
          <>
            <DataTable data={borrowings} columns={columns} onRowClick={(row) => navigate(`/borrowings/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  Previous
                </button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}