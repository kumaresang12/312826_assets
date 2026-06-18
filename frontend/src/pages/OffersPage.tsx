import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_offers } from '../api-client';
import type { OfferResponse, OfferListParams, OfferStatus } from '../types';
import { OFFER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
export default function OffersPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<OfferResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OfferListParams>({ status: undefined, page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const loadData = async (f: OfferListParams) => {
    setLoading(true);
    try { const res = await list_offers(f); setData(res.items); setTotal(res.total); }
    catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<OfferResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'applicant_name', header: 'Applicant' },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'interest_rate', header: 'Rate', render: v => `${v}%` },
    { key: 'monthly_payment', header: 'Monthly', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{v as string}</span> },
    { key: 'expires_at', header: 'Expires', render: v => formatDateTime(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Offers</h1></div>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: (e.target.value as OfferStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {OFFER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable columns={columns} data={data} onRowClick={r => navigate(`/offers/${r.id}`)} emptyMessage="No offers found" />
            <div className="pagination">
              <div className="pagination-info">Showing {data.length} of {total}</div>
              <div className="pagination-buttons">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages || totalPages === 0} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}