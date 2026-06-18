import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_offers } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OfferResponse, OfferListParams, OfferStatus } from '../types';
import { OFFER_STATUS_OPTIONS } from '../types';
export default function OffersPage() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState<OfferResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<OfferListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_offers({ ...filters, page, page_size: 20 });
      setOffers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const formatDate = (val: string) => new Date(val).toLocaleDateString('en-US');
  const getStatusPill = (status: OfferStatus) => {
    const styles: Record<OfferStatus, string> = { pending: 'pill-yellow', accepted: 'pill-green', declined: 'pill-red', expired: 'pill-gray' };
    return <span className={`pill ${styles[status]}`}>{status}</span>;
  };
  const columns: Column<OfferResponse>[] = [
    { key: 'applicant_name', header: 'Applicant' },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'interest_rate', header: 'Rate', render: v => `${v}%` },
    { key: 'monthly_payment', header: 'Monthly', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as OfferStatus) },
    { key: 'expires_at', header: 'Expires', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/offers/${row.id}`)}>View</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Offers</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as OfferStatus || undefined })); setPage(1); }}>
            <option value="">All</option>
            {OFFER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={offers} columns={columns} loading={loading} emptyMessage="No offers found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}