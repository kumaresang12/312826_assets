import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_meetings,
  get_meeting,
  create_meeting,
  update_meeting,
  delete_meeting
} from '../api-client';
import type { Meeting, MeetingCreate, MeetingUpdate, MeetingListParams } from '../types';
import { MEETING_TYPE_OPTIONS, MEETING_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MeetingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MeetingListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [detailMeeting, setDetailMeeting] = useState<Meeting | null>(null);
  const [form, setForm] = useState<MeetingCreate>({
    title: '',
    description: '',
    meeting_type: 'technical_deep_dive',
    scheduled_at: '',
    duration_minutes: 30,
    organizer: '',
    attendees: [],
    status: 'scheduled'
  });
  const loadMeetings = async (params: MeetingListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_meetings(params);
      setMeetings(res.items);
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
          const meeting = await get_meeting(id);
          setDetailMeeting(meeting);
        } catch (e) {
          setError((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailMeeting(null);
      loadMeetings(filters);
    }
  }, [id, filters]);
  const handleCreate = async () => {
    try {
      await create_meeting(form);
      setToast('Meeting created');
      setShowModal(false);
      resetForm();
      loadMeetings(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingMeeting) return;
    try {
      const updateData: MeetingUpdate = { ...form };
      await update_meeting(editingMeeting.id, updateData);
      setToast('Meeting updated');
      setShowModal(false);
      setEditingMeeting(null);
      resetForm();
      loadMeetings(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (meetingId: string) => {
    if (!window.confirm('Delete this meeting?')) return;
    try {
      await delete_meeting(meetingId);
      setToast('Meeting deleted');
      loadMeetings(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      meeting_type: 'technical_deep_dive',
      scheduled_at: '',
      duration_minutes: 30,
      organizer: '',
      attendees: [],
      status: 'scheduled'
    });
  };
  const openEdit = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setForm({
      title: meeting.title,
      description: meeting.description || '',
      meeting_type: meeting.meeting_type,
      scheduled_at: meeting.scheduled_at,
      duration_minutes: meeting.duration_minutes,
      organizer: meeting.organizer,
      attendees: meeting.attendees,
      status: meeting.status
    });
    setShowModal(true);
  };
  const columns: Column<Meeting>[] = [
    { key: 'title', header: 'Title' },
    { key: 'meeting_type', header: 'Type' },
    { key: 'scheduled_at', header: 'Time', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'organizer', header: 'Organizer' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{v}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => navigate(`/meetings/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => openEdit(row)}>Edit</button>
          <button className="btn-icon btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
        </div>
      )
    }
  ];
  if (detailMeeting) {
    return (
      <div className="page-container">
        <div className="page-header">
          <button className="btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1>Meeting Details</h1>
          <button className="btn-primary" onClick={() => openEdit(detailMeeting)}>Edit</button>
        </div>
        <div className="detail-card">
          <div className="detail-row"><label>Title:</label><span>{detailMeeting.title}</span></div>
          <div className="detail-row"><label>Type:</label><span>{detailMeeting.meeting_type}</span></div>
          <div className="detail-row"><label>Time:</label><span>{new Date(detailMeeting.scheduled_at).toLocaleString()}</span></div>
          <div className="detail-row"><label>Duration:</label><span>{detailMeeting.duration_minutes} minutes</span></div>
          <div className="detail-row"><label>Organizer:</label><span>{detailMeeting.organizer}</span></div>
          <div className="detail-row"><label>Attendees:</label><span>{detailMeeting.attendees.join(', ') || '-'}</span></div>
          <div className="detail-row"><label>Status:</label><span className={`status-badge status-${detailMeeting.status}`}>{detailMeeting.status}</span></div>
          <div className="detail-row"><label>Description:</label><span>{detailMeeting.description || '-'}</span></div>
          <div className="detail-row"><label>Created:</label><span>{new Date(detailMeeting.created_at).toLocaleString()}</span></div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Edit Meeting</h2>
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.meeting_type} onChange={(e) => setForm({ ...form, meeting_type: e.target.value as MeetingCreate['meeting_type'] })}>
                  {MEETING_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Time *</label>
                <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Duration (minutes)</label>
                <input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Organizer *</label>
                <input value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Attendees (comma-separated)</label>
                <input value={(form.attendees || []).join(', ')} onChange={(e) => setForm({ ...form, attendees: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MeetingCreate['status'] })}>
                  {MEETING_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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
        <h1>Meetings</h1>
        <button className="btn-primary" onClick={() => { resetForm(); setEditingMeeting(null); setShowModal(true); }}>+ Add Meeting</button>
      </div>
      <div className="filters-bar">
        <input
          placeholder="Search title..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          value={filters.meeting_type || ''}
          onChange={(e) => setFilters({ ...filters, meeting_type: (e.target.value || undefined) as MeetingListParams['meeting_type'], page: 1 })}
        >
          <option value="">All Types</option>
          {MEETING_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as MeetingListParams['status'], page: 1 })}
        >
          <option value="">All Statuses</option>
          {MEETING_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : meetings.length === 0 ? (
        <div className="empty-state">No meetings found.</div>
      ) : (
        <>
          <DataTable<Meeting> data={meetings} columns={columns} />
          <div className="pagination">
            <span>Total: {total}</span>
            <button
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span>Page {filters.page}</span>
            <button
              disabled={meetings.length < (filters.page_size || 20)}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingMeeting ? 'Edit Meeting' : 'Add Meeting'}</h2>
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={form.meeting_type} onChange={(e) => setForm({ ...form, meeting_type: e.target.value as MeetingCreate['meeting_type'] })}>
                {MEETING_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Time *</label>
              <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Organizer *</label>
              <input value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Attendees (comma-separated)</label>
              <input value={(form.attendees || []).join(', ')} onChange={(e) => setForm({ ...form, attendees: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MeetingCreate['status'] })}>
                {MEETING_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={editingMeeting ? handleUpdate : handleCreate}>
                {editingMeeting ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}