import { useState, useEffect } from 'react';
import { get_conversion_history } from '../api-client';
import DataTable from '../components/DataTable';
import { CURRENCY_OPTIONS } from '../types';
import type { Currency, ConversionRecord, ConversionHistoryParams, ConversionHistoryResponse } from '../types';

export default function ConversionsPage() {
  const [data, setData] = useState<ConversionHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ConversionHistoryParams>({
    page: 1,
    page_size: 20
  });

  const loadData = async (params: ConversionHistoryParams) => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_conversion_history(params);
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ConversionHistoryParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
  };

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = { page: 1, page_size: 20 };
    setFilters(clearedFilters);
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const columns = [
    {
      key: 'created_at' as keyof ConversionRecord,
      header: 'Date',
      render: (value: ConversionRecord[keyof ConversionRecord]) => 
        new Date(String(value)).toLocaleString()
    },
    {
      key: 'amount' as keyof ConversionRecord,
      header: 'Amount',
      render: (value: ConversionRecord[keyof ConversionRecord]) => 
        Number(value).toFixed(2)
    },
    {
      key: 'from_currency' as keyof ConversionRecord,
      header: 'From'
    },
    {
      key: 'to_currency' as keyof ConversionRecord,
      header: 'To'
    },
    {
      key: 'rate' as keyof ConversionRecord,
      header: 'Rate',
      render: (value: ConversionRecord[keyof ConversionRecord]) => 
        Number(value).toFixed(4)
    },
    {
      key: 'converted_amount' as keyof ConversionRecord,
      header: 'Converted Amount',
      render: (value: ConversionRecord[keyof ConversionRecord]) => 
        Number(value).toFixed(2)
    }
  ];

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Conversion History</h1>
        <p className="page-description">View past currency conversions</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>

        <div className="filter-section">
          <div className="filter-group">
            <label className="form-label">From Currency</label>
            <select
              className="form-select"
              value={filters.from_currency || ''}
              onChange={(e) => handleFilterChange('from_currency', e.target.value || undefined)}
            >
              <option value="">All currencies</option>
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="form-label">To Currency</label>
            <select
              className="form-select"
              value={filters.to_currency || ''}
              onChange={(e) => handleFilterChange('to_currency', e.target.value || undefined)}
            >
              <option value="">All currencies</option>
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>

          <div>
            <button
              className="btn btn-secondary"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Conversion History
            {data && (
              <span style={{ fontWeight: 'normal', color: 'var(--text-secondary)' }}>
                {' '}({data.total} total)
              </span>
            )}
          </h2>
        </div>

        <DataTable
          data={data?.items || []}
          columns={columns}
          loading={loading}
          emptyMessage="No conversion history found."
        />

        {data && totalPages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-secondary"
              onClick={() => handlePageChange(data.page - 1)}
              disabled={data.page <= 1}
            >
              Previous
            </button>
            
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(totalPages - 4, data.page - 2)) + i;
                return (
                  <button
                    key={pageNum}
                    className={`btn ${data.page === pageNum ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </span>

            <button
              className="btn btn-secondary"
              onClick={() => handlePageChange(data.page + 1)}
              disabled={data.page >= totalPages}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}