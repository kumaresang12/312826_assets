import { useState, useEffect } from 'react';
import { list_calculations, delete_calculation, clear_all_calculations } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CalculationResponse, CalculationListParams, Mode } from '../types';
import { MODE_OPTIONS } from '../types';

export default function CalculationsPage() {
  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CalculationListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: CalculationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_calculations(params);
      setCalculations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof CalculationListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined,
        page: 1
      }));
    }, 300);
    setDebounce(timeout);
  };

  const handleModeChange = (value: string) => {
    setFilters(prev => ({
      ...prev,
      mode: value as Mode | undefined,
      page: 1
    }));
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this calculation?')) return;
    try {
      await delete_calculation(id);
      setToast('Calculation deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all calculation history?')) return;
    try {
      await clear_all_calculations();
      setToast('All history cleared');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRowClick = (row: CalculationResponse) => {
    navigator.clipboard.writeText(row.expression);
    setToast('Copied to clipboard');
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const columns: Column<CalculationResponse>[] = [
    { key: 'expression', header: 'Expression' },
    {
      key: 'result',
      header: 'Result',
      render: (val) => Number(val).toLocaleString()
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (val) => <span className={`mode-badge ${val}`}>{String(val)}</span>
    },
    { key: 'calculation_type', header: 'Type' },
    {
      key: 'created_at',
      header: 'Date',
      render: (val) => new Date(String(val)).toLocaleString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-subtitle">View and manage your calculation history</p>
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">{total} Calculations</span>
          <button className="btn btn-danger btn-sm" onClick={handleClearAll}>
            Clear All
          </button>
        </div>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Mode</label>
            <select
              className="form-select filter-input"
              value={filters.mode || ''}
              onChange={e => handleModeChange(e.target.value)}
            >
              <option value="">All Modes</option>
              {MODE_OPTIONS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <input
              type="text"
              className="form-input filter-input"
              placeholder="Filter by type..."
              onChange={e => handleFilterChange('calculation_type', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="form-input filter-input"
              placeholder="Search expressions..."
              onChange={e => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state" style={{ color: 'var(--color-danger)' }}>{error}</div>
        ) : (
          <>
            <DataTable
              data={calculations}
              columns={columns}
              onRowClick={handleRowClick}
              actions={(row) => (
                <button className="delete-btn" onClick={() => handleDelete(row.id)}>
                  🗑️
                </button>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">
                Page {filters.page} of {totalPages}
              </span>
              <div className="pagination-btns">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}