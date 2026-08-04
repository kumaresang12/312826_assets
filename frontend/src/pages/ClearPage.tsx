import { useState, useEffect } from 'react';
import { get_calculations, delete_calculation, clear_calculations } from '../api-client';
import DataTable from '../components/DataTable';
import type { CalculationResponse, CalculationListParams } from '../types';
import type { Column } from '../components/DataTable';

export default function ClearPage() {
  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CalculationListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  });

  const loadCalculations = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_calculations(filters);
      setCalculations(data.calculations);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalculations();
  }, [filters]);

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this calculation?')) {
      try {
        await delete_calculation(id);
        setToast('Calculation deleted successfully');
        loadCalculations();
        setTimeout(() => setToast(null), 3000);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 3000);
      }
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear all calculation history? This action cannot be undone.')) {
      try {
        await clear_calculations();
        setToast('All calculations cleared successfully');
        loadCalculations();
        setTimeout(() => setToast(null), 3000);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 3000);
      }
    }
  };

  const handleFilterChange = (key: keyof CalculationListParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const columns: Column<CalculationResponse>[] = [
    { 
      key: 'expression', 
      header: 'Expression' 
    },
    { 
      key: 'result', 
      header: 'Result',
      render: (value, row) => row.has_error && row.error_message ? 
        <span className="error-text">{row.error_message}</span> : 
        String(value)
    },
    { 
      key: 'operation_type', 
      header: 'Operation',
      render: (value) => (
        <span className={`operation-pill operation-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button 
            className="icon-button danger"
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-subtitle">View and manage your calculation history</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Operation Type</label>
          <select
            className="filter-select"
            value={filters.operation_type || 'all'}
            onChange={(e) => handleFilterChange('operation_type', e.target.value === 'all' ? undefined : e.target.value)}
          >
            <option value="all">All</option>
            <option value="addition">Addition</option>
            <option value="subtraction">Subtraction</option>
            <option value="multiplication">Multiplication</option>
            <option value="division">Division</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Error Status</label>
          <select
            className="filter-select"
            value={filters.has_error === undefined ? 'all' : String(filters.has_error)}
            onChange={(e) => handleFilterChange('has_error', e.target.value === 'all' ? undefined : e.target.value === 'true')}
          >
            <option value="all">All</option>
            <option value="true">Errors Only</option>
            <option value="false">No Errors</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            className="filter-select"
            value={filters.sort_by || 'created_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            <option value="created_at">Created At</option>
            <option value="operand1">Operand 1</option>
            <option value="operand2">Operand 2</option>
            <option value="result">Result</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Order</label>
          <select
            className="filter-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="button" onClick={loadCalculations}>
              Refresh
            </button>
            <button className="button danger" onClick={handleClearAll}>
              Clear All
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error-text">Error: {error}</div>}

      <DataTable
        data={calculations}
        columns={columns}
        loading={loading}
        emptyMessage="No calculations found."
      />

      {totalPages > 1 && (
        <div className="pagination">
          <button 
            disabled={page === 1}
            onClick={() => handlePageChange(page - 1)}
          >
            Previous
          </button>
          
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
            if (pageNum > totalPages) return null;
            return (
              <button
                key={pageNum}
                className={page === pageNum ? 'active' : ''}
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          
          <button 
            disabled={page === totalPages}
            onClick={() => handlePageChange(page + 1)}
          >
            Next
          </button>
        </div>
      )}

      <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Showing {calculations.length} of {total} calculations
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}