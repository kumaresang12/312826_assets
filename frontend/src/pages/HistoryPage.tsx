import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_calculations, delete_calculation, clear_calculations, get_calculation_statistics } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { CalculationResponse, CalculationListParams, CalculationStatistics, Operation } from '../types';
import { OPERATION_OPTIONS } from '../types';
export default function HistoryPage() {
  const navigate = useNavigate();
  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<CalculationStatistics | null>(null);
  const [filters, setFilters] = useState<CalculationListParams>({ page: 1, page_size: 10 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    loadStats();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_calculations(filters);
      setCalculations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStats = async () => {
    try {
      const res = await get_calculation_statistics();
      setStats(res);
    } catch {
      // stats are optional
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this calculation?')) return;
    setDeleting(id);
    try {
      await delete_calculation(id);
      setCalculations((prev) => prev.filter((c) => c.id !== id));
      setTotal((prev) => prev - 1);
      showToast('Calculation deleted', 'success');
      loadStats();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setDeleting(null);
    }
  };
  const handleClearAll = async () => {
    if (!window.confirm('Clear all history? This cannot be undone.')) return;
    setClearing(true);
    try {
      await clear_calculations();
      setCalculations([]);
      setTotal(0);
      setTotalPages(0);
      showToast('All history cleared', 'success');
      loadStats();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setClearing(false);
    }
  };
  const handleView = (id: string) => {
    navigate(`/history/${id}`);
  };
  const handleFilterChange = (key: keyof CalculationListParams, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value === '' ? undefined : value,
      page: 1,
    }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const getOpClass = (op: Operation) => `op-pill op-${op}`;
  const columns: Column<CalculationResponse>[] = [
    { key: 'expression', header: 'Expression' },
    {
      key: 'result',
      header: 'Result',
      render: (_, row) => (
        <span style={{ color: row.is_error ? 'var(--danger)' : 'inherit' }} title={row.error_message || undefined}>
          {row.is_error ? 'Error' : row.result}
        </span>
      ),
    },
    {
      key: 'operation',
      header: 'Operation',
      render: (val) => <span className={getOpClass(val as Operation)}>{val as string}</span>,
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (val) => new Date(val as string).toLocaleString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => handleView(row.id)} title="View">👁️</button>
          <button
            className="icon-btn danger"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <button className="btn btn-danger" onClick={handleClearAll} disabled={clearing || calculations.length === 0}>
          {clearing ? 'Clearing...' : 'Clear All'}
        </button>
      </div>
      {stats && (
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-label">Total Calculations</div>
            <div className="stat-value">{stats.total_calculations}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Additions</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.operations_breakdown.add}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Subtractions</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.operations_breakdown.subtract}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Multiplications</div>
            <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.operations_breakdown.multiply}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Divisions</div>
            <div className="stat-value" style={{ color: 'var(--purple)' }}>{stats.operations_breakdown.divide}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Errors</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.error_count}</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <span className="card-title">History</span>
        </div>
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label>Operation</label>
              <select
                className="form-select"
                value={filters.operation || ''}
                onChange={(e) => handleFilterChange('operation', e.target.value)}
                style={{ minWidth: '140px' }}
              >
                <option value="">All</option>
                {OPERATION_OPTIONS.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label>Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>
          {loading ? (
            <div className="loading"><div className="spinner"></div></div>
          ) : error ? (
            <div className="empty-state" style={{ color: 'var(--danger)' }}>{error}</div>
          ) : (
            <DataTable<CalculationResponse> data={calculations} columns={columns} keyField="id" />
          )}
        </div>
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">
              Page {filters.page} of {totalPages} ({total} items)
            </span>
            <div className="pagination-btns">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handlePageChange((filters.page || 1) - 1)}
                disabled={(filters.page || 1) <= 1}
              >
                ← Prev
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handlePageChange((filters.page || 1) + 1)}
                disabled={(filters.page || 1) >= totalPages}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}