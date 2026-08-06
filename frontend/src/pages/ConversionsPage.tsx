import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_conversions, delete_conversion, get_currencies } from '../api-client';
import type { ConversionHistoryResponse, ConversionListParams, CurrencyResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ConversionsPage() {
  const navigate = useNavigate();
  const [conversions, setConversions] = useState<ConversionHistoryResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ConversionListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const curr = await get_currencies();
        setCurrencies(curr);
      } catch (e) {
        console.error(e);
      }
    };
    loadCurrencies();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_conversions({ ...filters, page, page_size: 20 });
        setConversions(data.items);
        setTotalPages(data.total_pages);
        setTotal(data.total);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this conversion?')) return;
    try {
      await delete_conversion(id);
      setConversions(conversions.filter(c => c.id !== id));
      setToast('Conversion deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleRepeat = (conv: ConversionHistoryResponse) => {
    navigate(`/?source=${conv.source_currency}&target=${conv.target_currency}&amount=${conv.source_amount}`);
  };

  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const columns: Column<ConversionHistoryResponse>[] = [
    { key: 'created_at', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'source_currency', header: 'From', render: (_, row) => `${row.source_amount.toLocaleString()} ${row.source_currency}` },
    { key: 'target_currency', header: '', render: () => '→' },
    { key: 'target_amount', header: 'To', render: (_, row) => `${row.target_amount.toLocaleString()} ${row.target_currency}` },
    { key: 'exchange_rate', header: 'Rate', render: v => Number(v).toFixed(6) },
    {
      key: 'rate_source', header: 'Source',
      render: v => v ? <span className={`pill pill-${v}`}>{String(v)}</span> : '-'
    },
    {
      key: 'actions', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleRepeat(row)} title="Repeat conversion">🔄</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Conversion History</h1></div>
      <div className="filter-bar">
        <div className="filter-group">
          <label>From Currency</label>
          <select
            value={filters.source_currency || ''}
            onChange={e => { setFilters({ ...filters, source_currency: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {currencies.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>To Currency</label>
          <select
            value={filters.target_currency || ''}
            onChange={e => { setFilters({ ...filters, target_currency: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {currencies.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>From Date</label>
          <input
            type="date"
            value={filters.date_from || ''}
            onChange={e => { setFilters({ ...filters, date_from: e.target.value || undefined }); setPage(1); }}
          />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input
            type="date"
            value={filters.date_to || ''}
            onChange={e => { setFilters({ ...filters, date_to: e.target.value || undefined }); setPage(1); }}
          />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear Filters</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="error-text">{error}</div>
        ) : conversions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <div className="empty-text">No conversions yet</div>
            <div className="empty-hint">Start converting currencies to see your history here!</div>
          </div>
        ) : (
          <>
            <DataTable data={conversions} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="page-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}