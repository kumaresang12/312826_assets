import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_leads } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { LeadResponse, LeadListParams, LeadStatus } from '../types';
import { LEAD_STATUS_OPTIONS, LEAD_SOURCE_OPTIONS, PRODUCT_INTEREST_OPTIONS } from '../types';
const getStatusPillClass = (status: LeadStatus): string => {
  const map: Record<LeadStatus, string> = { new: 'pill-gray', pending_review: 'pill-yellow', in_progress: 'pill-blue', qualified: 'pill-green', disqualified: 'pill-red' };
  return map[status] || 'pill-gray';
};
const getScoreClass = (score: number): string => {
  if (score >= 70) return 'score-high';
  if (score >= 50) return 'score-medium';
  return 'score-low';
};
export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as LeadStatus | null;
  const [filters, setFilters] = useState<LeadListParams>({
    status: initialStatus || undefined,
    search: '',
    lead_source: '',
    product_interest: '',
    date_from: '',
    date_to: '',
    page: 1,
    page_size: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadLeads = async (params: LeadListParams) => {
    setLoading(true);
    try {
      const data = await list_leads(params);
      setLeads(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadLeads(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300));
  };
  const handleFilterChange = (key: keyof LeadListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const columns: Column<LeadResponse>[] = [
    { key: 'company_name', header: 'Company Name' },
    { key: 'full_name', header: 'Full Name' },
    { key: 'product_interest', header: 'Product Interest', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'quality_score', header: 'Quality Score', render: (v) => <span className={`score-badge ${getScoreClass(v as number)}`}>{v}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as LeadStatus)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'lead_source', header: 'Lead Source', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created At', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">All Leads ({total})</h1>
        <button className="btn btn-primary" onClick={() => navigate('/leads/new')}>+ New Lead</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search leads..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {LEAD_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Lead Source</label>
          <select className="filter-select" value={filters.lead_source || ''} onChange={(e) => handleFilterChange('lead_source', e.target.value)}>
            <option value="">All</option>
            {LEAD_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Product Interest</label>
          <select className="filter-select" value={filters.product_interest || ''} onChange={(e) => handleFilterChange('product_interest', e.target.value)}>
            <option value="">All</option>
            {PRODUCT_INTEREST_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      {loading ? (
        <div className="card">Loading leads...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={leads} columns={columns} keyField="id" onRowClick={(row) => navigate(`/leads/${row.id}`)} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
}