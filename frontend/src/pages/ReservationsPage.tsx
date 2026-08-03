import { useState, useEffect } from 'react';
import { get_reservations, confirm_reservation, release_reservation } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ReservationResponse, ReservationListParams } from '../types';
import { RESERVATION_STATUS_OPTIONS } from '../types';
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = { SOFT: 'status-yellow', HARD: 'status-green', RELEASED: 'status-gray', EXPIRED: 'status-red' };
  return map[status] || 'status-gray';
};
export default function ReservationsPage() {
  const [reservations, setReservations] = useState<ReservationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ReservationListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const loadData = async (p: ReservationListParams) => {
    setLoading(true);
    try {
      const data = await get_reservations({ ...p, page, page_size: 20 });
      setReservations(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleOrderId = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, order_id: val || undefined })); }, 300));
  };
  const handleSku = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, sku: val || undefined })); }, 300));
  };
  const handleConfirm = async (id: string) => {
    setActionPending(id);
    try {
      const updated = await confirm_reservation(id);
      setReservations((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setToast('Reservation confirmed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleRelease = async (id: string) => {
    if (!window.confirm('Release this reservation?')) return;
    setActionPending(id);
    try {
      await release_reservation(id);
      setReservations((prev) => prev.filter((r) => r.id !== id));
      setToast('Reservation released');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const columns: Column<ReservationResponse>[] = [
    { key: 'order_id', header: 'Order ID', render: (v) => (v as string).slice(0, 8) + '...' },
    { key: 'sku', header: 'SKU' },
    { key: 'quantity', header: 'Quantity' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill ${getStatusClass(v as string)}`}>{v as string}</span> },
    { key: 'expires_at', header: 'Expires', render: (v) => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reservations</h1>
        <button className="refresh-btn" onClick={() => loadData(filters)}>🔄</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Order ID</label>
          <input className="filter-input" placeholder="Order ID..." onChange={(e) => handleOrderId(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">SKU</label>
          <input className="filter-input" placeholder="SKU..." onChange={(e) => handleSku(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as ReservationListParams['status'] || undefined })); }}>
            <option value="">All</option>
            {RESERVATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={reservations}
        columns={columns}
        loading={loading}
        emptyMessage="No active reservations"
        actions={(r) => (
          <>
            {r.status === 'SOFT' && (
              <button className="btn btn-primary btn-sm" onClick={() => handleConfirm(r.id)} disabled={actionPending === r.id}>
                {actionPending === r.id ? '...' : 'Confirm'}
              </button>
            )}
            {['SOFT', 'HARD'].includes(r.status) && (
              <button className="btn btn-secondary btn-sm" onClick={() => handleRelease(r.id)} disabled={actionPending === r.id}>
                {actionPending === r.id ? '...' : 'Release'}
              </button>
            )}
          </>
        )}
      />
      <div className="pagination">
        <div className="pagination-info">Showing {reservations.length} of {total} reservations</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}