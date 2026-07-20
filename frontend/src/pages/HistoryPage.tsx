import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_submission_history } from '../api-client';
import { STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import type { IdentitySubmissionResponse, SubmissionHistoryResponse, Status, DocumentType, HistoryListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function HistoryPage() {
  const [data, setData] = useState<SubmissionHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<HistoryListParams>({
    page: Number(searchParams.get('page')) || 1,
    page_size: 10,
    status: (searchParams.get('status') as Status) || undefined,
    document_type: (searchParams.get('document_type') as DocumentType) || undefined
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const response = await get_submission_history(filters);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters]);

  const updateFilters = (newFilters: Partial<HistoryListParams>) => {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleViewDetails = (id: string) => {
    navigate(`/history/${id}`);
  };

  const columns: Column<IdentitySubmissionResponse>[] = [
    {
      key: 'document_type',
      header: 'Document Type',
      render: (value) => String(value).replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
    },
    { key: 'file_name', header: 'File Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'verified_at',
      header: 'Verified',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleViewDetails(row.id)}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submission History</h1>
        <p className="page-subtitle">Track your document submissions</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: (e.target.value || undefined) as Status | undefined })}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => updateFilters({ document_type: (e.target.value || undefined) as DocumentType | undefined })}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        <button
          className="btn btn-secondary"
          onClick={() => updateFilters({ status: undefined, document_type: undefined })}
        >
          Clear Filters
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading submissions...</p>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-content">
            <p className="form-error">Error: {error}</p>
          </div>
        </div>
      ) : (
        <>
          <DataTable data={data?.items || []} columns={columns} />
          
          {data && data.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">
                Page {data.page} of {data.total_pages} ({data.total} total)
              </span>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(data.page - 1)}
                disabled={data.page <= 1}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(data.page + 1)}
                disabled={data.page >= data.total_pages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}