import { useState, useEffect } from 'react';
import { get_conversion_history, delete_conversion_history } from '../api-client';
import type { ConversionHistoryResponse, ConversionHistoryListParams, Currency } from '../types';
import { CURRENCY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function HistoryPage() {
  const [history, setHistory] = useState<ConversionHistoryResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ConversionHistoryListParams>({
    page: 1,
    page_size: 20
  });

  const loadHistory = async (params: ConversionHistoryListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_conversion_history(params);
      setHistory(data.items);
      setTotal(data.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this history entry?')) return;
    
    try {
      await delete_conversion_history(id);
      setHistory(history.filter(h => h.id !== id));
      setTotal(total - 1);
      setToast('History entry deleted');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure you want to clear all conversion history? This cannot be undone.')) return;
    
    try {
      const deletePromises = history.map(item => delete_conversion_history(item.id));
      await Promise.all(deletePromises);
      setHistory([]);
      setTotal(0);
      setToast('All history cleared');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handlePageChange = (newPage: number) => {
    const newFilters = { ...filters, page: newPage };
    setFilters(newFilters);
    loadHistory(newFilters);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const columns: Column<ConversionHistoryResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => new Date(value as string).toLocaleString()
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => `${Number(value).toLocaleString()} ${row.from_currency}`
    },
    {
      key: 'from_currency',
      header: 'From',
    },
    {
      key: 'to_currency',
      header: 'To',
    },
    {
      key: 'converted_amount',
      header: 'Converted Amount',
      render: (value, row) => `${Number(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })} ${row.to_currency}`
    },
    {
      key: 'exchange_rate',
      header: 'Rate',
      render: (value) => Number(value).toFixed(6)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          type="button"
          className="icon-button danger"
          onClick={() => handleDelete(row.id)}
        >
          🗑
        </button>
      )
    }
  ];

  const currentPage = filters.page || 1;
  const pageSize = filters.page_size || 20;
  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Conversion History</h1>
        <p className="page-description">View and manage your currency conversion history</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Conversion History</h2>
            {history.length > 0 && (
              <button
                type="button"
                className="button button-danger"
                onClick={handleClearHistory}
              >
                Clear All History
              </button>
            )}
          </div>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">From Currency</label>
              <select
                className="form-select"
                value={filters.from_currency || ''}
                onChange={(e) => {
                  const newFilters = {
                    ...filters,
                    from_currency: e.target.value ? e.target.value as Currency : undefined,
                    page: 1
                  };
                  setFilters(newFilters);
                  loadHistory(newFilters);
                }}
              >
                <option value="">All currencies</option>
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">To Currency</label>
              <select
                className="form-select"
                value={filters.to_currency || ''}
                onChange={(e) => {
                  const newFilters = {
                    ...filters,
                    to_currency: e.target.value ? e.target.value as Currency : undefined,
                    page: 1
                  };
                  setFilters(newFilters);
                  loadHistory(newFilters);
                }}
              >
                <option value="">All currencies</option>
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={history}
            columns={columns}
            loading={loading}
            emptyMessage="No conversion history found."
          />

          {total > pageSize && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, total)} of {total} entries
              </div>
              
              <div className="pagination-controls">
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={currentPage <= 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  Previous
                </button>
                
                <span style={{ padding: '0 1rem' }}>
                  Page {currentPage} of {totalPages}
                </span>
                
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default HistoryPage;