import { useState, useEffect } from 'react';
import { get_calculations, delete_calculation } from '../api-client';
import DataTable from '../components/DataTable';
import type { Calculation, CalculationListParams } from '../types';

export default function CalculationsPage() {
  const [calculations, setCalculations] = useState<Calculation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [filters, setFilters] = useState<CalculationListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc',
  });

  useEffect(() => {
    loadCalculations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timeout = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timeout);
    }
  }, [toast]);

  const loadCalculations = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_calculations(filters);
      setCalculations(data.items);
      setTotal(data.total);
      setPage(data.page);
      setPageSize(data.page_size);
      setPages(data.pages);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) return;

    setDeleting(id);
    try {
      await delete_calculation(id);
      setToast('Calculation deleted successfully');
      loadCalculations();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleFilterChange = (key: keyof CalculationListParams, value: string | number | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value, page: key !== 'page' ? 1 : Number(value) || 1 }));
  };

  const columns = [
    {
      key: 'formatted_result' as keyof Calculation,
      header: 'Result',
    },
    {
      key: 'operator' as keyof Calculation,
      header: 'Operator',
      render: (value: Calculation[keyof Calculation]) => (
        <span style={{ fontFamily: 'monospace', fontSize: '1.2em' }}>
          {value === '*' ? '×' : value === '/' ? '÷' : value}
        </span>
      ),
    },
    {
      key: 'operand1' as keyof Calculation,
      header: 'First Number',
    },
    {
      key: 'operand2' as keyof Calculation,
      header: 'Second Number',
    },
    {
      key: 'created_at' as keyof Calculation,
      header: 'Date',
      render: (value: Calculation[keyof Calculation]) => 
        new Date(String(value)).toLocaleDateString() + ' ' + new Date(String(value)).toLocaleTimeString(),
    },
    {
      key: 'id' as keyof Calculation,
      header: 'Actions',
      render: (value: Calculation[keyof Calculation], row: Calculation) => (
        <div className="table-actions">
          <button
            className="btn btn-danger btn-small"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      ),
    },
  ];

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Calculation History</h1>
        </div>
        <div className="card">
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-subtitle">View and manage your calculation history</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Operator</label>
          <select
            className="form-select"
            value={filters.operator || ''}
            onChange={(e) => handleFilterChange('operator', e.target.value || undefined)}
          >
            <option value="">All</option>
            <option value="+">+ (Addition)</option>
            <option value="-">- (Subtraction)</option>
            <option value="*">× (Multiplication)</option>
            <option value="/">÷ (Division)</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'created_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            <option value="created_at">Date</option>
            <option value="result">Result</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Order</label>
          <select
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>
      </div>

      <DataTable
        data={calculations}
        columns={columns}
        loading={loading}
        emptyMessage="No calculations found"
      />

      {!loading && pages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-secondary btn-small"
            disabled={page <= 1}
            onClick={() => handleFilterChange('page', page - 1)}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {pages} ({total} total)
          </span>
          <button
            className="btn btn-secondary btn-small"
            disabled={page >= pages}
            onClick={() => handleFilterChange('page', page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}