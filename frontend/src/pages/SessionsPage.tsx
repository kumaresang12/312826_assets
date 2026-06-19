import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_sessions, create_session, update_session, delete_session, list_users, list_geofences } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SessionResponse, SessionCreateRequest, SessionUpdateRequest, SessionListParams, SessionStatus, UserResponse, GeofenceResponse } from '../types';
import { SESSION_STATUS_OPTIONS } from '../types';

export default function SessionsPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SessionListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editSession, setEditSession] = useState<SessionResponse | null>(null);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [geofences, setGeofences] = useState<GeofenceResponse[]>([]);
  const [form, setForm] = useState<SessionCreateRequest>({ name: '', teacher_id: '', geofence_id: '', scheduled_start: '', scheduled_end: '', late_threshold_minutes: 15 });
  const [editForm, setEditForm] = useState<SessionUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: SessionListParams) => {
    setLoading(true);
    try {
      const res = await list_sessions(params);
      setSessions(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadFormData = async () => {
    try {
      const [usersRes, geofencesRes] = await Promise.all([
        list_users({ role: 'teacher', page_size: 100 }),
        list_geofences({ is_active: true, page_size: 100 })
      ]);
      setTeachers(usersRes.items);
      setGeofences(geofencesRes.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadFormData();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_session(form);
      setToast('Session created successfully');
      setShowModal(false);
      setForm({ name: '', teacher_id: '', geofence_id: '', scheduled_start: '', scheduled_end: '', late_threshold_minutes: 15 });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSession) return;
    setSubmitting(true);
    try {
      await update_session(editSession.id, editForm);
      setToast('Session updated successfully');
      setEditSession(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this session?')) return;
    try {
      await delete_session(id);
      setToast('Session deleted successfully');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEdit = (session: SessionResponse) => {
    setEditSession(session);
    setEditForm({
      name: session.name,
      description: session.description,
      status: session.status,
      scheduled_start: session.scheduled_start.slice(0, 16),
      scheduled_end: session.scheduled_end.slice(0, 16),
      late_threshold_minutes: session.late_threshold_minutes
    });
  };

  const getStatusPill = (status: SessionStatus) => {
    const cls = status === 'scheduled' ? 'pill-blue' : status === 'active' ? 'pill-green' : status === 'completed' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const columns: Column<SessionResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'geofence_name', header: 'Location' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as SessionStatus) },
    { key: 'scheduled_start', header: 'Scheduled Start', render: v => formatDate(v as string) },
    { key: 'attendance_count', header: 'Attendance' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/sessions/${row.id}`)}>View</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sessions</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Session</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: (e.target.value as SessionStatus) || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_from || ''}
            onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_to || ''}
            onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
          />
        </div>
      </div>
      <DataTable data={sessions} columns={columns} loading={loading} emptyMessage="No sessions found." />
      <div className="pagination">
        <span className="pagination-info">Showing {sessions.length} of {total} sessions</span>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
          <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Session</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher <span className="required">*</span></label>
                  <select className="form-select" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })} required>
                    <option value="">Select teacher</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location <span className="required">*</span></label>
                  <select className="form-select" value={form.geofence_id} onChange={e => setForm({ ...form, geofence_id: e.target.value })} required>
                    <option value="">Select location</option>
                    {geofences.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Start <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_start} onChange={e => setForm({ ...form, scheduled_start: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled End <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_end} onChange={e => setForm({ ...form, scheduled_end: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Late Threshold (minutes)</label>
                  <input type="number" className="form-input" value={form.late_threshold_minutes || 15} onChange={e => setForm({ ...form, late_threshold_minutes: Number(e.target.value) })} min={1} max={60} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editSession && (
        <div className="modal-overlay" onClick={() => setEditSession(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Session</h2>
              <button className="modal-close" onClick={() => setEditSession(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as SessionStatus })}>
                    {SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Start</label>
                  <input type="datetime-local" className="form-input" value={editForm.scheduled_start || ''} onChange={e => setEditForm({ ...editForm, scheduled_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled End</label>
                  <input type="datetime-local" className="form-input" value={editForm.scheduled_end || ''} onChange={e => setEditForm({ ...editForm, scheduled_end: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Late Threshold (minutes)</label>
                  <input type="number" className="form-input" value={editForm.late_threshold_minutes || ''} onChange={e => setEditForm({ ...editForm, late_threshold_minutes: Number(e.target.value) })} min={1} max={60} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditSession(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}