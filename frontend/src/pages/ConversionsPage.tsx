import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_conversions, delete_conversion } from '../api-client';
import type { ConversionResponse, ConversionListParams, ConversionListResponse } from '../types';
import { CURRENCY_OPTIONS, type CurrencyCode } from '../types';
import DataTable, { type Column } from '../components/DataTable';
export default function HistoryPage() {
  const navigate = useNavigate();
  const [conversions, setConversions] = useState<ConversionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ConversionListParams>({ page: 1, page_size: 10 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadConversions();
  }, [filters]);
  const loadConversions = async () => {
    setLoading(true);
    try {
      const data = await list_conversions(filters);
      setConversions(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this conversion from history?')) return;
    try {
      await delete_conversion(id);
      loadConversions();
      showToast('Conversion deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRepeat = (conv: ConversionResponse) => {
    navigate(`/?source=${conv.source_currency}&target=${conv.target_currency}&amount=${conv.source_amount}`);
  };
  const handleClearFilters = () => {
    setFilters({ page: 1, page_size: 10 });
  };
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const formatAmount = (num: number) => num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const getCurrencyClass = (code: string) => code.toLowerCase();
  const columns: Column<ConversionResponse>[] = [
    { key: 'created_at', header: 'Date', render: (v) => <span className="time-ago">{formatDate(v as string)}</span> },
    { key: 'source_amount', header: 'From', render: (v, row) => (
      <span className="amount-display">{formatAmount(v as number)} <span className={`currency-pill ${getCurrencyClass(row.source_currency)}`}>{row.source_currency}</span></span>
    )},
    { key: 'converted_amount', header: 'To', render: (v, row) => (
      <span className="amount-display">{formatAmount(v as number)} <span className={`currency-pill ${getCurrencyClass(row.target_currency)}`}>{row.target_currency}</span></span>
    )},
    { key: 'exchange_rate', header: 'Rate', render: (v) => <span className="amount-display">{(v as number).toFixed(4)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={() => handleRepeat(row)} title="Repeat conversion">
          ↻ Repeat
        </button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)} title="Delete">
          🗑
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Conversion History</h1>
        <p className="page-subtitle">View and manage your past currency conversions</p>
      </div>
      <div className="card">
        <div className="filters-row">
          <div className="form-group">
            <label className="form-label">From Currency</label>
            <select
              className="form-select"
              value={filters.source_currency || ''}
              onChange={(e) => setFilters({ ...filters, source_currency: e.target.value as CurrencyCode || undefined, page: 1 })}
            >
              <option value="">All</option>
              {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">To Currency</label>
            <select
              className="form-select"
              value={filters.target_currency || ''}
              onChange={(e) => setFilters({ ...filters, target_currency: e.target.value as CurrencyCode || undefined, page: 1 })}
            >
              <option value="">All</option>
              {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })}
            />
          </div>
          <button className="btn btn-secondary" onClick={handleClearFilters}>Clear Filters</button>
        </div>
        <DataTable<ConversionResponse>
          data={conversions?.items || []}
          columns={columns}
          loading={loading}
          emptyMessage="No conversions yet. Start converting!"
        />
        {conversions && conversions.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {((conversions.page - 1) * conversions.page_size) + 1} - {Math.min(conversions.page * conversions.page_size, conversions.total)} of {conversions.total}
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={conversions.page <= 1}
                onClick={() => setFilters({ ...filters, page: conversions.page - 1 })}
              >
                Previous
              </button>
              <span style={{ padding: '0.5rem', fontSize: '0.875rem' }}>
                Page {conversions.page} of {conversions.total_pages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={conversions.page >= conversions.total_pages}
                onClick={() => setFilters({ ...filters, page: conversions.page + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}