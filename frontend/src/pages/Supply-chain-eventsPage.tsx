import { useState, useEffect } from 'react';
import { list_supply_chain_events, create_supply_chain_event, update_supply_chain_event, delete_supply_chain_event } from '../api-client';
import type { SupplyChainEventResponse, SupplyChainEventCreate, SupplyChainEventUpdate, SupplyChainEventListParams, EventType, Severity } from '../types';
import { EVENT_TYPE_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function SupplyChainEventsPage() {
  const [events, setEvents] = useState<SupplyChainEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SupplyChainEventListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<SupplyChainEventResponse | null>(null);
  const [form, setForm] = useState<SupplyChainEventCreate>({ event_type: 'shipment_update', title: '', severity: 'info' });
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_supply_chain_events(filters); setEvents(res.items); setTotal(res.total); setTotalPages(res.total_pages); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try { await create_supply_chain_event(form); setShowModal(false); setForm({ event_type: 'shipment_update', title: '', severity: 'info' }); setToast('Event created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { const u: SupplyChainEventUpdate = { title: form.title, description: form.description, severity: form.severity }; await update_supply_chain_event(editItem.id, u); setEditItem(null); setShowModal(false); setToast('Event updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete?')) return;
    try { await delete_supply_chain_event(id); setToast('Deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const getSeverityBadge = (sev: string) => {
    const c: Record<string, string> = { info: 'badge-blue', warning: 'badge-yellow', critical: 'badge-red' };
    return <span className={`badge ${c[sev] || 'badge-gray'}`}>{sev}</span>;
  };
  const columns: Column<SupplyChainEventResponse>[] = [
    { key: 'event_type', header: 'Type', render: (v) => <span className="badge badge-cyan">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityBadge(String(v)) },
    { key: 'supplier_name', header: 'Supplier', render: (v) => String(v ?? '-') },
    { key: 'is_acknowledged', header: 'Ack', render: (v) => v ? '✓' : '✗' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ event_type: row.event_type, title: row.title, description: row.description, severity: row.severity }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Supply Chain Events</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ event_type: 'shipment_update', title: '', severity: 'info' }); setShowModal(true); }}>+ New Event</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="filters-bar">
        <input type="text" placeholder="Search title..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select value={filters.event_type || ''} onChange={(e) => setFilters({ ...filters, event_type: (e.target.value || undefined) as EventType | undefined, page: 1 })}>
          <option value="">All Types</option>
          {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: (e.target.value || undefined) as Severity | undefined, page: 1 })}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading-spinner">Loading...</div> : events.length === 0 ? <div className="empty-state">No events found.</div> : (
        <DataTable<SupplyChainEventResponse> data={events} columns={columns} keyField="id" />
      )}
      <div className="pagination">
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
        <span>Page {filters.page} of {totalPages} ({total} total)</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Event' : 'Create Event'}</h2>
            <div className="form-group">
              <label>Event Type *</label>
              <select value={form.event_type} onChange={(e) => setForm({ ...form, event_type: e.target.value as typeof form.event_type })} disabled={!!editItem}>
                {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Title *</label>
              <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Severity *</label>
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}