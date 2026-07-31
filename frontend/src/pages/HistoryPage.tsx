import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_calculations, delete_calculation, clear_calculations } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CalculationResponse, CalculationListParams, Operation } from '../types';
import { OPERATION_OPTIONS } from '../types';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CalculationListParams>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadCalculations();
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const loadCalculations = async () => {
    setLoading(true);
    try {
      const res = await list_calculations({ ...filters, page, page_size: pageSize });
      setCalculations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this calculation?')) return;
    setDeleting(id);
    try {
      await delete_calculation(id);
      setToast('Calculation deleted');
      loadCalculations();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all calculation history?')) return;
    setLoading(true);
    try {
      await clear_calculations();
      setToast('All calculations cleared');
      setCalculations([]);
      setTotal(0);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleUse = (calc: CalculationResponse) => {
    navigate(`/?value=${calc.result}`);
  };

  const handleFilterChange = (key: keyof CalculationListParams, value: string) => {
    setPage(1);
    if (value === '' || value === 'all') {
      const newFilters = { ...filters };
      delete newFilters[key];
      setFilters(newFilters);
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
  };

  const getOperationPill = (op: Operation) => {
    return <span className={`pill pill-${op}`}>{op}</span>;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const columns: Column<CalculationResponse>[] = [
    { key: 'expression', header: 'Expression' },
    {
      key: 'result_display',
      header: 'Result',
      render: (val, row) => (
        <span className={row.is_error ? 'error-text' : ''}>{String(val)}</span>
      )
    },
    {
      key: 'operation',
      header: 'Operation',
      render: (val) => getOperationPill(val as Operation)
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (val) => formatDate(String(val))
    }
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Calculation History</h1>
        <button className="btn btn-danger" onClick={handleClearAll} disabled={loading || calculations.length === 0}>
          Clear All
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <span className="filter-label">Operation</span>
            <select
              className="select"
              value={filters.operation || 'all'}
              onChange={e => handleFilterChange('operation', e.target.value)}
            >
              <option value="all">All</option>
              {OPERATION_OPTIONS.map(op => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">From Date</span>
            <input
              className="input"
              type="date"
              value={filters.date_from || ''}
              onChange={e => handleFilterChange('date_from', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <span className="filter-label">To Date</span>
            <input
              className="input"
              type="date"
              value={filters.date_to || ''}
              onChange={e => handleFilterChange('date_to', e.target.value)}
            />
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading…</div>
        ) : calculations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🧮</div>
            <p>No calculations yet. Start calculating!</p>
          </div>
        ) : (
          <>
            <DataTable<CalculationResponse>
              data={calculations}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-sm btn-primary" onClick={() => handleUse(row)}>
                    Use
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(row.id)}
                    disabled={deleting === row.id}
                  >
                    {deleting === row.id ? '…' : '🗑'}
                  </button>
                </div>
              )}
            />
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={() => setPage(p => p - 1)}
                disabled={page === 1}
              >
                Previous
              </button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button
                className="pagination-btn"
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}