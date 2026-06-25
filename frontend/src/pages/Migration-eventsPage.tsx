import { useState, useEffect } from 'react';
import { list_migration_events, list_services, create_migration_event, update_migration_event, delete_migration_event } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationEventResponse, MigrationEventCreate, MigrationEventUpdate, MigrationEventListParams, ServiceResponse, EventType, Outcome } from '../types';
import { EVENT_TYPE_OPTIONS, OUTCOME_OPTIONS } from '../types';
export default function EventsPage() {
  const [events, setEvents] = useState<MigrationEventResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<MigrationEventListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MigrationEventResponse | null>(null);
  const loadData = async (params: MigrationEventListParams) => {
    setLoading(true);
    try {
      const data = await list_migration_events(params);
      setEvents(data.items);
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
  useEffect(() => {
    const loadServices = async () => {
      try {
        const data = await list_services({ page_size: 100 });
        setServices(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadServices();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async (data: MigrationEventCreate) => {
    try {
      await create_migration_event(data);
      setShowCreateModal(false);
      setToast({ message: 'Event created', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleUpdate = async (data: MigrationEventUpdate) => {
    if (!editingEvent) return;
    try {
      await update_migration_event(editingEvent.id, data);
      setEditingEvent(null);
      setToast({ message: 'Event updated', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await delete_migration_event(id);
      setToast({ message: 'Event deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<MigrationEventResponse>[] = [
    { key: 'event_date', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'service_name', header: 'Service' },
    { key: 'event_type', header: 'Type', render: (v) => <span className={`pill ${getEventTypePillClass(v as string)}`}>{String(v)}</span> },
    { key: 'title', header: 'Title' },
    { key: 'outcome', header: 'Outcome', render: (v) => <span className={`pill ${getOutcomePillClass(v as string)}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => setEditingEvent(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Events</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Event</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.service_id || ''} onChange={e => setFilters(f => ({ ...f, service_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Services</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.event_type || ''} onChange={e => setFilters(f => ({ ...f, event_type: e.target.value as EventType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={events} columns={columns} keyField="id" />}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && <CreateEventModal services={services} onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />}
      {editingEvent && <EditEventModal event={editingEvent} onClose={() => setEditingEvent(null)} onSubmit={handleUpdate} />}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function CreateEventModal({ services, onClose, onSubmit }: { services: ServiceResponse[]; onClose: () => void; onSubmit: (data: MigrationEventCreate) => void }) {
  const [form, setForm] = useState<MigrationEventCreate>({
    service_id: services[0]?.id || '',
    event_type: 'deployment',
    event_date: new Date().toISOString().slice(0, 16),
    title: '',
    description: '',
    outcome: 'pending'
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit({ ...form, event_date: new Date(form.event_date).toISOString() });
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Add Event</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Service</label>
              <select className="form-select" value={form.service_id} onChange={e => setForm({ ...form, service_id: e.target.value })} required>
                {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Event Type</label>
              <select className="form-select" value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value as EventType })} required>
                {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Event Date</label>
              <input className="form-input" type="datetime-local" value={form.event_date} onChange={e => setForm({ ...form, event_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Outcome</label>
              <select className="form-select" value={form.outcome} onChange={e => setForm({ ...form, outcome: e.target.value as Outcome })}>
                {OUTCOME_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditEventModal({ event, onClose, onSubmit }: { event: MigrationEventResponse; onClose: () => void; onSubmit: (data: MigrationEventUpdate) => void }) {
  const [form, setForm] = useState<MigrationEventUpdate>({
    event_type: event.event_type,
    event_date: new Date(event.event_date).toISOString().slice(0, 16),
    title: event.title,
    description: event.description || '',
    outcome: event.outcome
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit({ ...form, event_date: form.event_date ? new Date(form.event_date).toISOString() : undefined });
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Event</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Event Type</label>
              <select className="form-select" value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value as EventType })}>
                {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Event Date</label>
              <input className="form-input" type="datetime-local" value={form.event_date || ''} onChange={e => setForm({ ...form, event_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Outcome</label>
              <select className="form-select" value={form.outcome} onChange={e => setForm({ ...form, outcome: e.target.value as Outcome })}>
                {OUTCOME_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function getEventTypePillClass(type: string): string {
  switch (type) {
    case 'deployment': return 'pill-blue';
    case 'incident': return 'pill-red';
    case 'checkpoint': return 'pill-purple';
    case 'rollback': return 'pill-orange';
    case 'cutover': return 'pill-green';
    default: return 'pill-gray';
  }
}
function getOutcomePillClass(outcome: string): string {
  switch (outcome) {
    case 'success': return 'pill-green';
    case 'failure': return 'pill-red';
    case 'pending': return 'pill-yellow';
    default: return 'pill-gray';
  }
}