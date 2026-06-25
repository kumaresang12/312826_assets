import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_service, update_service, list_migration_events, create_migration_event, update_migration_event, delete_migration_event } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ServiceResponse, ServiceUpdate, MigrationEventResponse, MigrationEventCreate, MigrationEventUpdate, Status, Complexity, EventType, Outcome } from '../types';
import { STATUS_OPTIONS, COMPLEXITY_OPTIONS, EVENT_TYPE_OPTIONS, OUTCOME_OPTIONS } from '../types';
export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [events, setEvents] = useState<MigrationEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MigrationEventResponse | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [svc, evts] = await Promise.all([
          get_service(id),
          list_migration_events({ service_id: id, page_size: 100 })
        ]);
        setService(svc);
        setEvents(evts.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const reloadEvents = async () => {
    if (!id) return;
    const evts = await list_migration_events({ service_id: id, page_size: 100 });
    setEvents(evts.items);
  };
  const handleUpdateService = async (data: ServiceUpdate) => {
    if (!id) return;
    try {
      const updated = await update_service(id, data);
      setService(updated);
      setShowEditModal(false);
      setToast({ message: 'Service updated', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleCreateEvent = async (data: MigrationEventCreate) => {
    try {
      await create_migration_event(data);
      setShowEventModal(false);
      setToast({ message: 'Event created', type: 'success' });
      reloadEvents();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleUpdateEvent = async (data: MigrationEventUpdate) => {
    if (!editingEvent) return;
    try {
      await update_migration_event(editingEvent.id, data);
      setEditingEvent(null);
      setToast({ message: 'Event updated', type: 'success' });
      reloadEvents();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await delete_migration_event(eventId);
      setToast({ message: 'Event deleted', type: 'success' });
      reloadEvents();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!service) return <div className="error">Service not found</div>;
  const eventColumns: Column<MigrationEventResponse>[] = [
    { key: 'event_date', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'event_type', header: 'Type', render: (v) => <span className={`pill ${getEventTypePillClass(v as string)}`}>{String(v)}</span> },
    { key: 'title', header: 'Title' },
    { key: 'outcome', header: 'Outcome', render: (v) => <span className={`pill ${getOutcomePillClass(v as string)}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => setEditingEvent(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDeleteEvent(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/services')}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: 12 }}>{service.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${getStatusPillClass(service.status)}`}>{formatStatus(service.status)}</span>
            <span className={`pill ${getComplexityPillClass(service.complexity)}`}>{service.complexity}</span>
            <span className="pill pill-gray">Wave {service.wave}</span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Service</button>
      </div>
      {service.description && <p style={{ marginBottom: 24, color: 'var(--gray-600)' }}>{service.description}</p>}
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Parity Score</div>
          <div className="detail-item-value">{service.parity_score !== null ? `${service.parity_score}%` : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Test Coverage</div>
          <div className="detail-item-value">{service.test_coverage !== null ? `${service.test_coverage}%` : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Traffic Percentage</div>
          <div className="detail-item-value">{service.traffic_percentage}%</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${service.traffic_percentage}%` }}></div>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Estimated LOC</div>
          <div className="detail-item-value">{service.estimated_loc.toLocaleString()}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Owner</div>
          <div className="detail-item-value">{service.owner_name || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Java Repo</div>
          <div className="detail-item-value">{service.java_repo_url || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Python Repo</div>
          <div className="detail-item-value">{service.python_repo_url || '-'}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Migration Events</span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowEventModal(true)}>+ Add Event</button>
        </div>
        <div className="card-body">
          <DataTable data={events} columns={eventColumns} keyField="id" />
        </div>
      </div>
      {showEditModal && <EditServiceModal service={service} onClose={() => setShowEditModal(false)} onSubmit={handleUpdateService} />}
      {showEventModal && <CreateEventModal serviceId={service.id} onClose={() => setShowEventModal(false)} onSubmit={handleCreateEvent} />}
      {editingEvent && <EditEventModal event={editingEvent} onClose={() => setEditingEvent(null)} onSubmit={handleUpdateEvent} />}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function EditServiceModal({ service, onClose, onSubmit }: { service: ServiceResponse; onClose: () => void; onSubmit: (data: ServiceUpdate) => void }) {
  const [form, setForm] = useState<ServiceUpdate>({
    name: service.name,
    description: service.description || '',
    wave: service.wave,
    complexity: service.complexity,
    status: service.status,
    estimated_loc: service.estimated_loc,
    java_repo_url: service.java_repo_url || '',
    python_repo_url: service.python_repo_url || '',
    owner_name: service.owner_name || '',
    parity_score: service.parity_score ?? undefined,
    test_coverage: service.test_coverage ?? undefined,
    traffic_percentage: service.traffic_percentage
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Service</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Status })}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Complexity</label>
              <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Parity Score (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.parity_score ?? ''} onChange={e => setForm({ ...form, parity_score: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Traffic Percentage (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.traffic_percentage ?? ''} onChange={e => setForm({ ...form, traffic_percentage: Number(e.target.value) })} />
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
function CreateEventModal({ serviceId, onClose, onSubmit }: { serviceId: string; onClose: () => void; onSubmit: (data: MigrationEventCreate) => void }) {
  const [form, setForm] = useState<MigrationEventCreate>({
    service_id: serviceId,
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
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'parallel_run': return 'pill-yellow';
    case 'completed': return 'pill-green';
    case 'rollback': return 'pill-red';
    default: return 'pill-gray';
  }
}
function getComplexityPillClass(complexity: string): string {
  switch (complexity) {
    case 'low': return 'pill-green';
    case 'medium': return 'pill-yellow';
    case 'high': return 'pill-red';
    default: return 'pill-gray';
  }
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
function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}