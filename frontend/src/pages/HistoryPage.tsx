import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_calculation_history, delete_calculation_history, clear_calculation_history } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CalculationHistoryResponse, CalculationHistoryListParams, CalculationType } from '../types';
import { CALCULATION_TYPE_OPTIONS } from '../types';
export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CalculationHistoryResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CalculationHistoryListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_calculation_history(filters);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this history entry?')) return;
    setDeleting(id);
    try {
      await delete_calculation_history(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Deleted successfully', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(null);
    }
  };
  const handleClearAll = async () => {
    if (!window.confirm('Clear all history? This cannot be undone.')) return;
    setClearing(true);
    try {
      await clear_calculation_history();
      setItems([]);
      setTotal(0);
      showToast('History cleared', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setClearing(false);
    }
  };
  const handleRerun = (item: CalculationHistoryResponse) => {
    navigate(`/calculator/${item.calculation_type}`);
  };
  const getPillClass = (type: CalculationType) => {
    return `pill pill-${type}`;
  };
  const columns: Column<CalculationHistoryResponse>[] = [
    {
      key: 'calculation_type',
      header: 'Type',
      render: (val) => <span className={getPillClass(val as CalculationType)}>{String(val)}</span>
    },
    { key: 'result_summary', header: 'Result' },
    { key: 'label', header: 'Label', render: (val) => String(val || '-') },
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
        <p className="page-subtitle">View and manage your past calculations</p>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Type</label>
              <select
                className="form-select"
                value={filters.calculation_type || ''}
                onChange={e => setFilters(f => ({ ...f, calculation_type: e.target.value as CalculationType || undefined, page: 1 }))}
              >
                <option value="">All Types</option>
                {CALCULATION_TYPE_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.from_date?.split('T')[0] || ''}
                onChange={e => setFilters(f => ({ ...f, from_date: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.to_date?.split('T')[0] || ''}
                onChange={e => setFilters(f => ({ ...f, to_date: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))}
              />
            </div>
          </div>
          {items.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={handleClearAll} disabled={clearing}>
              {clearing ? 'Clearing...' : 'Clear All'}
            </button>
          )}
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-icon" onClick={() => handleRerun(row)} title="Re-run">
                    🔄
                  </button>
                  <button
                    className="btn-icon"
                    onClick={() => handleDelete(row.id)}
                    disabled={deleting === row.id}
                    title="Delete"
                  >
                    {deleting === row.id ? '...' : '🗑️'}
                  </button>
                </div>
              )}
            />
            {total > (filters.page_size || 20) && (
              <div className="pagination">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                  disabled={(filters.page || 1) <= 1}
                >
                  Previous
                </button>
                <span style={{ padding: '8px 16px', color: 'var(--text-muted)' }}>
                  Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                  disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}