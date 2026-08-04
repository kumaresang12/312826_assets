import { useState, useEffect } from 'react';
import { get_calculations, delete_calculation, clear_calculations } from '../api-client';
import DataTable from '../components/DataTable';
import type { CalculationResponse, CalculationListParams, Operation } from '../types';
import { OPERATION_OPTIONS } from '../types';

export default function ClearPage() {
  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CalculationListParams>({
    page: 1,
    page_size: 50,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    loadCalculations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCalculations = async () => {
    setLoading(true);
    try {
      const response = await get_calculations(filters);
      setCalculations(response.calculations);
      setTotal(response.total);
      setPage(response.page);
      setPageSize(response.page_size);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof CalculationListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
      page: 1, // Reset to first page when filtering
    }));
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) {
      return;
    }

    setDeleting(id);
    try {
      await delete_calculation(id);
      setToast('Calculation deleted successfully');
      loadCalculations();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all calculation history? This action cannot be undone.')) {
      return;
    }

    setClearing(true);
    try {
      await clear_calculations();
      setToast('All calculations cleared successfully');
      loadCalculations();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setClearing(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  const getOperationPill = (operation: Operation) => {
    return (
      <span className={`operation-pill operation-${operation}`}>
        {operation}
      </span>
    );
  };

  const columns = [
    {
      key: 'expression' as const,
      header: 'Expression',
    },
    {
      key: 'result' as const,
      header: 'Result',
      render: (value: CalculationResponse[keyof CalculationResponse], _: CalculationResponse) => String(value),
    },
    {
      key: 'operation' as const,
      header: 'Operation',
      render: (value: CalculationResponse[keyof CalculationResponse], _: CalculationResponse) => getOperationPill(value as Operation),
    },
    {
      key: 'created_at' as const,
      header: 'Date',
      render: (value: CalculationResponse[keyof CalculationResponse], _: CalculationResponse) => formatDate(value as string),
    },
    {
      key: 'id' as const,
      header: 'Actions',
      render: (_: CalculationResponse[keyof CalculationResponse], row: CalculationResponse) => (
        <button
          className="btn btn-danger"
          onClick={() => handleDelete(row.id)}
          disabled={deleting === row.id}
        >
          {deleting === row.id ? 'Deleting...' : 'Delete'}
        </button>
      ),
    },
  ];

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-description">View and manage your calculation history</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Filters</h2>
            <button
              className="btn btn-danger"
              onClick={handleClearAll}
              disabled={clearing || calculations.length === 0}
            >
              {clearing ? 'Clearing...' : 'Clear All History'}
            </button>
          </div>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Operation</label>
            <select
              className="filter-input"
              value={filters.operation || ''}
              onChange={(e) => handleFilterChange('operation', e.target.value as Operation)}
            >
              <option value="">All Operations</option>
              {OPERATION_OPTIONS.map((op) => (
                <option key={op} value={op}>
                  {op.charAt(0).toUpperCase() + op.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">From Date</label>
            <input
              type="date"
              className="filter-input"
              value={filters.date_from || ''}
              onChange={(e) => handleFilterChange('date_from', e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">To Date</label>
            <input
              type="date"
              className="filter-input"
              value={filters.date_to || ''}
              onChange={(e) => handleFilterChange('date_to', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">History ({total} calculations)</h2>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
        ) : calculations.length === 0 ? (
          <div className="empty-state">
            <h3>No calculations found</h3>
            <p>Start using the calculator to build your history.</p>
          </div>
        ) : (
          <>
            <DataTable data={calculations} columns={columns} />
            
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-primary"
                  onClick={() => handleFilterChange('page', Math.max(1, page - 1))}
                  disabled={page <= 1}
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="btn btn-primary"
                  onClick={() => handleFilterChange('page', Math.min(totalPages, page + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Failed') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}