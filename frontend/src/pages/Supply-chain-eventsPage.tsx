import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_supply_chain_events, create_supply_chain_event, get_supply_chain_event, delete_supply_chain_event } from '../api-client';
import type { SupplyChainEventResponse, SupplyChainEventCreate, SupplyChainEventListParams } from '../types';
import { EVENT_TYPE_OPTIONS, SEVERITY_OPTIONS, EVENT_STATUS_OPTIONS } from '../types';
export default function SupplyChainEventsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<SupplyChainEventResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SupplyChainEventListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState<SupplyChainEventResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<SupplyChainEventCreate>({ event_type: 'shipment_created', source_system: '' });
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => { setLoading(true); try { const res = await list_supply_chain_events(filters); setItems(res.items); setTotal(res.total); } catch (e) { showToast((e as Error).message, 'error'); } finally { setLoading(false); } };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) get_supply_chain_event(id).then(setDetail).catch(e => showToast(e.message, 'error')); else setDetail(null); }, [id]);
  const handleCreate = async () => { try { await create_supply_chain_event(form); setShowCreate(false); loadData(); showToast('Event created', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleDelete = async (item: SupplyChainEventResponse) => { if (!window.confirm('Delete?')) return; try { await delete_supply_chain_event(item.id); loadData(); showToast('Deleted', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const severityPill = (s: string) => <span className={`pill ${s === 'critical' ? 'pill-danger' : s === 'warning' ? 'pill-warning' : 'pill-info'}`}>{s}</span>;
  const statusPill = (s: string) => <span className={`pill ${s === 'resolved' ? 'pill-success' : s === 'escalated' ? 'pill-danger' : s === 'processing' ? 'pill-warning' : 'pill-gray'}`}>{s}</span>;
  const columns: Column<SupplyChainEventResponse>[] = [
    { key: 'event_type', header: 'Type', render: v => String(v).replace(/_/g, ' ') },
    { key: 'severity', header: 'Severity', render: v => severityPill(String(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'location', header: 'Location', render: v => v ? String(v) : '-' },
    { key: 'source_system', header: 'Source' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div style={{ display: 'flex', gap: '8px' }} onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    ) }
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div className="page">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      <div className="page-header">
        <h1>Supply Chain Events</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Event</button>
      </div>
      <div className="filters">
        <input placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select value={filters.event_type || ''} onChange={e => setFilters({ ...filters, event_type: (e.target.value as SupplyChainEventListParams['event_type']) || undefined, page: 1 })}>
          <option value="">All Types</option>
          {EVENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value as SupplyChainEventListParams['status']) || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {EVENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : items.length === 0 ? <div className="empty">No events found.</div> : (
        <>
          <DataTable<SupplyChainEventResponse> data={items} columns={columns} onRowClick={r => navigate(`/supply-chain/${r.id}`)} />
          <div className="pagination">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Create Event</h2>
            <label>Event Type *<select value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value as SupplyChainEventCreate['event_type'] })}>{EVENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></label>
            <label>Source System *<input value={form.source_system} onChange={e => setForm({ ...form, source_system: e.target.value })} /></label>
            <label>Severity<select value={form.severity || ''} onChange={e => setForm({ ...form, severity: (e.target.value as SupplyChainEventCreate['severity']) || undefined })}><option value="">Select</option>{SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></label>
            <label>Location<input value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value || undefined })} /></label>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {detail && (
        <div className="modal-overlay" onClick={() => navigate('/supply-chain')}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Event Details</h2>
            <p><strong>ID:</strong> {detail.id}</p>
            <p><strong>Type:</strong> {detail.event_type.replace(/_/g, ' ')}</p>
            <p><strong>Severity:</strong> {severityPill(detail.severity)}</p>
            <p><strong>Status:</strong> {statusPill(detail.status)}</p>
            <p><strong>Source:</strong> {detail.source_system}</p>
            <p><strong>Location:</strong> {detail.location || '-'}</p>
            <p><strong>Created:</strong> {new Date(detail.created_at).toLocaleString()}</p>
            <div className="modal-actions">
              <button className="btn" onClick={() => navigate('/supply-chain')}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}