import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import { get_meetings, create_meeting, update_meeting, delete_meeting, get_timezones } from '../api-client';
import type { 
  MeetingResponse, 
  MeetingListParams, 
  CreateMeetingRequest,
  TimezoneResponse,
  MeetingStatus
} from '../types';
import { MEETING_STATUS_OPTIONS } from '../types';

function MeetingsPage() {
  const [meetings, setMeetings] = useState<MeetingResponse[]>([]);
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [filters, setFilters] = useState<MeetingListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateMeetingRequest>({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    timezone: '',
    participant_emails: [],
    location: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadMeetings = async (params: MeetingListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_meetings(params);
      setMeetings(response.meetings);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTimezones = async () => {
    try {
      const response = await get_timezones();
      setTimezones(response.timezones);
    } catch (err) {
      console.error('Failed to load timezones:', err);
    }
  };

  useEffect(() => {
    loadMeetings(filters);
  }, [filters]);

  useEffect(() => {
    loadTimezones();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof MeetingListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await update_meeting(editingId, form);
        setMeetings(prev => prev.map(m => m.id === editingId ? updated : m));
        setToast('Meeting updated successfully');
      } else {
        const newMeeting = await create_meeting(form);
        setMeetings(prev => [newMeeting, ...prev]);
        setToast('Meeting created successfully');
      }
      setShowModal(false);
      setEditingId(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      start_time: '',
      end_time: '',
      timezone: '',
      participant_emails: [],
      location: ''
    });
  };

  const handleEdit = (meeting: MeetingResponse) => {
    setEditingId(meeting.id);
    setForm({
      title: meeting.title,
      description: meeting.description,
      start_time: meeting.start_time.slice(0, 16),
      end_time: meeting.end_time.slice(0, 16),
      timezone: meeting.timezone,
      participant_emails: meeting.participant_emails,
      location: meeting.location
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this meeting?')) return;
    try {
      await delete_meeting(id);
      setMeetings(prev => prev.filter(m => m.id !== id));
      setToast('Meeting deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatParticipantEmails = (emails: string[], setter: (emails: string[]) => void) => {
    return {
      value: emails.join(', '),
      onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const emailList = e.target.value.split(',').map(email => email.trim()).filter(Boolean);
        setter(emailList);
      }
    };
  };

  const columns = [
    {
      key: 'title' as keyof MeetingResponse,
      header: 'Title'
    },
    {
      key: 'start_time' as keyof MeetingResponse,
      header: 'Start Time',
      render: (value: MeetingResponse[keyof MeetingResponse], row: MeetingResponse) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'end_time' as keyof MeetingResponse,
      header: 'End Time',
      render: (value: MeetingResponse[keyof MeetingResponse], row: MeetingResponse) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'timezone' as keyof MeetingResponse,
      header: 'Timezone'
    },
    {
      key: 'status' as keyof MeetingResponse,
      header: 'Status',
      render: (value: MeetingResponse[keyof MeetingResponse], row: MeetingResponse) => (
        <span className={`status-pill status-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'participant_emails' as keyof MeetingResponse,
      header: 'Participants',
      render: (value: MeetingResponse[keyof MeetingResponse], row: MeetingResponse) => Array.isArray(value) ? value.length : 0
    },
    {
      key: 'id' as keyof MeetingResponse,
      header: 'Actions',
      render: (value: MeetingResponse[keyof MeetingResponse], row: MeetingResponse) => (
        <div className="actions-cell">
          <button 
            className="icon-btn"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn"
            onClick={() => handleDelete(String(value))}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Meetings</h1>
        <p className="page-subtitle">Schedule and manage your meetings</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All statuses</option>
            {MEETING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Start Date</label>
          <input 
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">End Date</label>
          <input 
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-primary"
            onClick={() => {
              setEditingId(null);
              resetForm();
              setShowModal(true);
            }}
          >
            + Schedule Meeting
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="loading">Loading meetings...</div>}
      {!loading && <DataTable data={meetings} columns={columns} />}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Edit Meeting' : 'Schedule Meeting'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Title <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="input"
                    value={form.title}
                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time <span className="form-required">*</span></label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.start_time}
                    onChange={(e) => setForm(prev => ({ ...prev, start_time: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time <span className="form-required">*</span></label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.end_time}
                    onChange={(e) => setForm(prev => ({ ...prev, end_time: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Timezone <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, timezone: e.target.value }))}
                    required
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Participant Emails</label>
                  <textarea
                    className="textarea"
                    placeholder="Enter emails separated by commas"
                    {...formatParticipantEmails(form.participant_emails || [], 
                      (emails) => setForm(prev => ({ ...prev, participant_emails: emails })))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="input"
                    value={form.location}
                    onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default MeetingsPage;