import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_orders, get_dashboard_stats, update_order_status, assign_rider_to_order, list_available_riders } from '../api-client';
import type { OrderResponse, OrderListParams, DashboardStatsResponse, OrderStatus, OrderStatusUpdate, RiderResponse } from '../types';
import { ORDER_STATUS_OPTIONS, ORDER_STATUS_UPDATE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OrderListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [riderModal, setRiderModal] = useState<string | null>(null);
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [selectedRider, setSelectedRider] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadOrders = async (params: OrderListParams) => {
    setLoading(true);
    try {
      const data = await list_orders({ ...params, page, page_size: 20 });
      setOrders(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStats = async () => {
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadOrders(filters);
    loadStats();
  }, [filters, page]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleStatusFilter = (status: string) => {
    setFilters(f => ({ ...f, status: status === 'all' ? undefined : status as OrderStatus }));
    setPage(1);
  };
  const handleDateFilter = (field: 'date_from' | 'date_to', value: string) => {
    setFilters(f => ({ ...f, [field]: value || undefined }));
    setPage(1);
  };
  const handleStatusChange = async (orderId: string, newStatus: OrderStatusUpdate) => {
    try {
      const updated = await update_order_status(orderId, { status: newStatus });
      setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
      setToast('Status updated');
      loadStats();
    } catch (e) {
      setToast((e as Error).message);
    }
    setStatusDropdown(null);
  };
  const openRiderModal = async (orderId: string) => {
    setRiderModal(orderId);
    setSelectedRider(null);
    try {
      const data = await list_available_riders({ status: 'available' });
      setRiders(data.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssignRider = async () => {
    if (!riderModal || !selectedRider) return;
    setAssigning(true);
    try {
      const updated = await assign_rider_to_order(riderModal, { rider_id: selectedRider });
      setOrders(prev => prev.map(o => o.id === riderModal ? updated : o));
      setToast('Rider assigned');
      setRiderModal(null);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAssigning(false);
    }
  };
  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="status-dropdown">
        <span className={`status-pill status-${row.status}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          {row.status.replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-menu" onClick={e => e.stopPropagation()}>
            {ORDER_STATUS_UPDATE_OPTIONS.filter(s => s !== row.status).map(s => (
              <div key={s} className="status-option" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'item_count', header: 'Items' },
    { key: 'total_amount', header: 'Total', render: v => `CHF ${Number(v).toFixed(2)}` },
    { key: 'estimated_delivery_time', header: 'Est. Delivery', render: v => new Date(String(v)).toLocaleTimeString() },
    { key: 'is_late', header: 'Status', render: (_, row) => row.is_late ? <span className="late-badge">LATE {row.delay_minutes}m</span> : <span style={{ color: 'var(--color-success)' }}>On Time</span> },
    { key: 'rider_name', header: 'Rider', render: (v, row) => v || (row.status === 'ready' ? <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openRiderModal(row.id); }}>Assign</button> : '—') },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-secondary" onClick={() => loadOrders(filters)}>↻ Refresh</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => handleStatusFilter('pending')}>
            <div className="stat-value">{stats.pending_orders}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card" onClick={() => handleStatusFilter('preparing')}>
            <div className="stat-value">{stats.preparing_orders}</div>
            <div className="stat-label">Preparing</div>
          </div>
          <div className="stat-card" onClick={() => handleStatusFilter('ready')}>
            <div className="stat-value">{stats.ready_orders}</div>
            <div className="stat-label">Ready</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">CHF {stats.total_revenue.toFixed(2)}</div>
            <div className="stat-label">Today's Revenue</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || 'all'} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => handleDateFilter('date_from', e.target.value)} placeholder="From" />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => handleDateFilter('date_to', e.target.value)} placeholder="To" />
          <input type="text" className="filter-input" placeholder="Search orders..." onChange={e => handleSearch(e.target.value)} />
        </div>
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <>
            <DataTable data={orders} columns={columns} keyExtractor={o => o.id} onRowClick={o => navigate(`/orders/${o.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {riderModal && (
        <div className="modal-overlay" onClick={() => setRiderModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Rider</h2>
              <button className="modal-close" onClick={() => setRiderModal(null)}>×</button>
            </div>
            {riders.length === 0 ? <div className="empty-state">No available riders</div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {riders.map(r => (
                  <div key={r.id} className={`rider-card ${selectedRider === r.id ? 'selected' : ''}`} onClick={() => setSelectedRider(r.id)}>
                    <div className="rider-info">
                      <div className="rider-name">{r.name}</div>
                      <div className="rider-stats">⭐ {r.rating.toFixed(1)} · {r.total_deliveries} deliveries</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setRiderModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!selectedRider || assigning} onClick={handleAssignRider}>
                {assigning ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}