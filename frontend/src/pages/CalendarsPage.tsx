import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import { get_calendars, create_calendar, update_calendar, delete_calendar, get_timezones } from '../api-client';
import type { 
  CalendarResponse, 
  CreateCalendarRequest,
  TimezoneResponse,
  CalendarProvider,
  CalendarSyncStatus
} from '../types';
import { CALENDAR_PROVIDER_OPTIONS, CALENDAR_SYNC_STATUS_OPTIONS } from '../types';

function CalendarsPage() {
  const [calendars, setCalendars] = useState<CalendarResponse[]>([]);
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateCalendarRequest>({
    provider: 'google',
    external_id: '',
    name: '',
    timezone: '',
    sync_enabled: true,
    color: '#3b82f6'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [providerFilter, setProviderFilter] = useState<string>('');
  const [syncStatusFilter, setSyncStatusFilter] = useState<string>('');

  const loadCalendars = async () => {
    setLoading(true);
    try {
      const response = await get_calendars();
      setCalendars(response.calendars);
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
    loadCalendars();
    loadTimezones();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const filteredCalendars = calendars.filter(calendar => {
    if (providerFilter && calendar.provider !== providerFilter) return false;
    if (syncStatusFilter && calendar.sync_status !== syncStatusFilter) return false;
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await update_calendar(editingId, form);
        setCalendars(prev => prev.map(c => c.id === editingId ? updated : c));
        setToast('Calendar updated successfully');
      } else {
        const newCalendar = await create_calendar(form);
        setCalendars(prev => [newCalendar, ...prev]);
        setToast('Calendar connected successfully');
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
      provider: 'google',
      external_id: '',
      name: '',
      timezone: '',
      sync_enabled: true,
      color: '#3b82f6'
    });
  };

  const handleEdit = (calendar: CalendarResponse) => {
    setEditingId(calendar.id);
    setForm({
      provider: calendar.provider,
      external_id: calendar.external_id,
      name: calendar.name,
      timezone: calendar.timezone,
      sync_enabled: calendar.sync_enabled,
      color: calendar.color
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to disconnect this calendar?')) return;
    try {
      await delete_calendar(id);
      setCalendars(prev => prev.filter(c => c.id !== id));
      setToast('Calendar disconnected successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSyncToggle = async (calendar: CalendarResponse) => {
    try {
      const updated = await update_calendar(calendar.id, {
        ...calendar,
        sync_enabled: !calendar.sync_enabled
      });
      setCalendars(prev => prev.map(c => c.id === calendar.id ? updated : c));
      setToast('Sync settings updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns = [
    {
      key: 'name' as keyof CalendarResponse,
      header: 'Name'
    },
    {
      key: 'provider' as keyof CalendarResponse,
      header: 'Provider',
      render: (value: CalendarResponse[keyof CalendarResponse], row: CalendarResponse) => (
        <span className={`status-pill provider-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'timezone' as keyof CalendarResponse,
      header: 'Timezone'
    },
    {
      key: 'sync_status' as keyof CalendarResponse,
      header: 'Sync Status',
      render: (value: CalendarResponse[keyof CalendarResponse], row: CalendarResponse) => (
        <span className={`status-pill status-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'last_sync' as keyof CalendarResponse,
      header: 'Last Sync',
      render: (value: CalendarResponse[keyof CalendarResponse], row: CalendarResponse) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'sync_enabled' as keyof CalendarResponse,
      header: 'Sync Enabled',
      render: (value: CalendarResponse[keyof CalendarResponse], row: CalendarResponse) => (
        <button
          className="btn btn-small"
          onClick={() => handleSyncToggle(row)}
        >
          {value ? 'Enabled' : 'Disabled'}
        </button>
      )
    },
    {
      key: 'id' as keyof CalendarResponse,
      header: 'Actions',
      render: (value: CalendarResponse[keyof CalendarResponse], row: CalendarResponse) => (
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
        <h1 className="page-title">Connected Calendars</h1>
        <p className="page-subtitle">Manage your calendar connections and sync settings</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Provider</label>
          <select 
            className="select"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
          >
            <option value="">All providers</option>
            {CALENDAR_PROVIDER_OPTIONS.map(provider => (
              <option key={provider} value={provider}>{provider}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Sync Status</label>
          <select 
            className="select"
            value={syncStatusFilter}
            onChange={(e) => setSyncStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {CALENDAR_SYNC_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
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
            + Connect Calendar
          </button>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary"
            onClick={loadCalendars}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="loading">Loading calendars...</div>}
      {!loading && <DataTable data={filteredCalendars} columns={columns} />}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Edit Calendar' : 'Connect Calendar'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Provider <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.provider}
                    onChange={(e) => setForm(prev => ({ ...prev, provider: e.target.value as CalendarProvider }))}
                    required
                  >
                    {CALENDAR_PROVIDER_OPTIONS.map(provider => (
                      <option key={provider} value={provider}>{provider}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">External ID <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="input"
                    value={form.external_id}
                    onChange={(e) => setForm(prev => ({ ...prev, external_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Timezone</label>
                  <select
                    className="select"
                    value={form.timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, timezone: e.target.value }))}
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="input"
                    value={form.color}
                    onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={form.sync_enabled}
                      onChange={(e) => setForm(prev => ({ ...prev, sync_enabled: e.target.checked }))}
                    />
                    Enable sync
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Connect'}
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

export default CalendarsPage;