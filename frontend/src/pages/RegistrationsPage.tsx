import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_registrations } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RegistrationResponse, RegistrationListParams, Status } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function RegistrationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const initialStatus = searchParams.get('status') as Status | null;
  const [filters, setFilters] = useState<RegistrationListParams>({
    search: '',
    status: initialStatus || undefined,
    consent_given: undefined,
    page: 1,
    page_size: 20
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: RegistrationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_registrations(params);
      setRegistrations(data.items);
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
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleStatusChange = (value: string) => {
    setFilters(f => ({
      ...f,
      status: value ? (value as Status) : undefined,
      page: 1
    }));
  };

  const handleConsentChange = (value: string) => {
    setFilters(f => ({
      ...f,
      consent_given: value === '' ? undefined : value === 'true',
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const columns: Column<RegistrationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'date_of_birth', header: 'Date of Birth', render: v => formatDate(v as string) },
    {
      key: 'status',
      header: 'Status',
      render: v => <span className={`pill pill-${v}`}>{v as string}</span>
    },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <button className="btn-icon" onClick={() => loadData(filters)} title="Refresh">
          🔄
        </button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => handleStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.consent_given === undefined ? '' : String(filters.consent_given)}
          onChange={e => handleConsentChange(e.target.value)}
        >
          <option value="">All Consent</option>
          <option value="true">Consent Given</option>
          <option value="false">No Consent</option>
        </select>
        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          {total} registration{total !== 1 ? 's' : ''}
        </span>
      </div>
      {error && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-body" style={{ color: 'var(--color-danger)' }}>{error}</div>
        </div>
      )}
      <DataTable
        data={registrations}
        columns={columns}
        onRowClick={row => navigate(`/registrations/${row.id}`)}
        loading={loading}
        emptyMessage="No registrations found. Start by creating a new registration."
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, page - 2) + i;
            if (pageNum > totalPages) return null;
            return (
              <button
                key={pageNum}
                className={`pagination-btn ${pageNum === page ? 'active' : ''}`}
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}