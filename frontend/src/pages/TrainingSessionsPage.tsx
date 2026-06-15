import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_training_sessions,
  get_training_session,
  create_training_session,
  update_training_session,
  delete_training_session
} from '../api-client';
import type { TrainingSession, TrainingSessionCreate, TrainingSessionUpdate, TrainingSessionListParams } from '../types';
import { MEETING_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TrainingSessionsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TrainingSessionListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingSession, setEditingSession] = useState<TrainingSession | null>(null);
  const [detailSession, setDetailSession] = useState<TrainingSession | null>(null);
  const [form, setForm] = useState<TrainingSessionCreate>({
    title: '',
    description: '',
    scheduled_at: '',
    duration_minutes: 60,
    status: 'scheduled'
  });
  const loadSessions = async (params: TrainingSessionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_training_sessions(params);
      setSessions(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          const session = await get_training_session(id);
          setDetailSession(session);
        } catch (e) {
          setError((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailSession(null);
      loadSessions(filters);
    }
  }, [id, filters]);
  const handleCreate = async () => {
    try {
      await create_training_session(form);
      setToast('Training session created');
      setShowModal(false);
      resetForm();
      loadSessions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingSession) return;
    try {
      const updateData: TrainingSessionUpdate = { ...form };
      await update_training_session(editingSession.id, updateData);
      setToast('Training session updated');
      setShowModal(false);
      setEditingSession(null);
      resetForm();
      loadSessions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (sessionId: string) => {
    if (!window.confirm('Delete this training session?')) return;
    try {
      await delete_training_session(sessionId);
      setToast('Training session deleted');
      loadSessions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      scheduled_at: '',
      duration_minutes: 60,
      status: 'scheduled'
    });
  };
  const openEdit = (session: TrainingSession) => {
    setEditingSession(session);
    setForm({
      title: session.title,
      description: session.description || '',
      scheduled_at: session.scheduled_at,
      duration_minutes: session.duration_minutes,
      status: session.status
    });
    setShowModal(true);
  };
  const columns: Column<TrainingSession>[] = [
    { key: 'title', header: 'Title' },
    { key: 'scheduled_at', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{v}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => navigate(`/training/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => openEdit(row)}>Edit</button>
          <button className="btn-icon btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
        </div>
      )
    }
  ];
  if (detailSession) {
    return (
      <div className="page-container">
        <div className="page-header">
          <button className="btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1>Training Session Details</h1>
          <button className="btn-primary" onClick={() => openEdit(detailSession)}>Edit</button>
        </div>
        <div className="detail-card">
          <div className="detail-row"><label>Title:</label><span>{detailSession.title}</span></div>
          <div className="detail-row"><label>Date:</label><span>{new Date(detailSession.scheduled_at).toLocaleString()}</span></div>
          <div className="detail-row"><label>Duration:</label><span>{detailSession.duration_minutes} minutes</span></div>
          <div className="detail-row"><label>Status:</label><span className={`status-badge status-${detailSession.status}`}>{detailSession.status}</span></div>
          <div className="detail-row"><label>Description:</label><span>{detailSession.description || '-'}</span></div>
          <div className="detail-row"><label>Created:</label><span>{new Date(detailSession.created_at).toLocaleString()}</span></div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Edit Training Session</h2>
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Duration (minutes)</label>
                <input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TrainingSessionCreate['status'] })}>
                  {MEETING_STATUS_OPTIONS.map((s: string) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn-primary" onClick={handleUpdate}>Update</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Training Sessions</h1>
        <button className="btn-primary" onClick={() => { resetForm(); setEditingSession(null); setShowModal(true); }}>+ Add Session</button>
      </div>
      <div className="filters-bar">
        <input
          placeholder="Search title..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as TrainingSessionListParams['status'], page: 1 })}
        >
          <option value="">All Statuses</option>
          {MEETING_STATUS_OPTIONS.map((s: string) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : sessions.length === 0 ? (
        <div className="empty-state">No training sessions found.</div>
      ) : (
        <>
          <DataTable<TrainingSession> data={sessions} columns={columns} />
          <div className="pagination">
            <span>Total: {total}</span>
            <button
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span>Page {filters.page}</span>
            <button
              disabled={sessions.length < (filters.page_size || 20)}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingSession ? 'Edit Training Session' : 'Add Training Session'}</h2>
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TrainingSessionCreate['status'] })}>
                {MEETING_STATUS_OPTIONS.map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={editingSession ? handleUpdate : handleCreate}>
                {editingSession ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}