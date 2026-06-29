import { useState, useEffect } from 'react';
import { list_available_riders } from '../api-client';
import type { RiderResponse, RiderListParams, RiderStatus } from '../types';
import { RIDER_STATUS_OPTIONS } from '../types';
export default function RidersPage() {
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RiderListParams>({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const loadRiders = async () => {
    setLoading(true);
    try {
      const data = await list_available_riders({ ...filters, page, page_size: 20 });
      setRiders(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadRiders();
  }, [filters, page]);
  const handleStatusFilter = (status: string) => {
    setFilters(f => ({ ...f, status: status === 'all' ? undefined : status as RiderStatus }));
    setPage(1);
  };
  const getStatusColor = (status: RiderStatus) => {
    switch (status) {
      case 'available': return 'var(--color-success)';
      case 'busy': return 'var(--color-warning)';
      case 'offline': return 'var(--color-text-light)';
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Riders</h1>
        <button className="btn btn-secondary" onClick={loadRiders}>↻ Refresh</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || 'all'} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {RIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <span style={{ color: 'var(--color-text-light)', fontSize: '0.875rem' }}>{total} riders total</span>
        </div>
        {loading ? <div className="loading"><div className="spinner" /></div> : riders.length === 0 ? (
          <div className="empty-state">No riders found</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {riders.map(rider => (
              <div key={rider.id} className="card" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ fontWeight: '600', fontSize: '1rem' }}>{rider.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--color-text-light)' }}>{rider.phone}</div>
                  </div>
                  <span style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '500', background: getStatusColor(rider.status), color: 'white' }}>
                    {rider.status}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem', fontSize: '0.875rem' }}>
                  <div>⭐ {rider.rating.toFixed(1)}</div>
                  <div>🚴 {rider.total_deliveries} deliveries</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}