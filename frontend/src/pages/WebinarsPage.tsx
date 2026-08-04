import { useState, useEffect } from 'react';
import { get_webinars, create_webinar, update_webinar, delete_webinar } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { WebinarResponse, WebinarListParams, CreateWebinarInput, UpdateWebinarInput } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function WebinarsPage() {
  const [webinars, setWebinars] = useState<WebinarResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WebinarListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingWebinar, setEditingWebinar] = useState<WebinarResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState<CreateWebinarInput>({
    title: '',
    description: '',
    scheduled_at: '',
    duration_minutes: 60,
    max_attendees: null,
    status: 'draft'
  });

  const [editForm, setEditForm] = useState<UpdateWebinarInput | null>(null);

  const loadWebinars = async (params: WebinarListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_webinars(params);
      setWebinars(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWebinars(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newWebinar = await create_webinar(createForm);
      setWebinars(prev => [newWebinar, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        scheduled_at: '',
        duration_minutes: 60,
        max_attendees: null,
        status: 'draft'
      });
      setToast('Webinar created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWebinar || !editForm) return;
    setSubmitting(true);
    try {
      const updatedWebinar = await update_webinar(editingWebinar.id, editForm);
      setWebinars(prev => prev.map(w => w.id === updatedWebinar.id ? updatedWebinar : w));
      setShowEditModal(false);
      setEditingWebinar(null);
      setEditForm(null);
      setToast('Webinar updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (webinar: WebinarResponse) => {
    if (!window.confirm(`Delete webinar "${webinar.title}"?`)) return;
    try {
      await delete_webinar(webinar.id);
      setWebinars(prev => prev.filter(w => w.id !== webinar.id));
      setToast('Webinar deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (webinar: WebinarResponse) => {
    setEditingWebinar(webinar);
    setEditForm({
      title: webinar.title,
      description: webinar.description,
      scheduled_at: webinar.scheduled_at,
      duration_minutes: webinar.duration_minutes,
      max_attendees: webinar.max_attendees,
      status: webinar.status
    });
    setShowEditModal(true);
  };

  const handleStatusChange = async (webinar: WebinarResponse, newStatus: string) => {
    try {
      const updatedWebinar = await update_webinar(webinar.id, {
        ...webinar,
        status: newStatus as any
      });
      setWebinars(prev => prev.map(w => w.id === updatedWebinar.id ? updatedWebinar : w));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<WebinarResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'scheduled_at', 
      header: 'Scheduled At',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'duration_minutes', header: 'Duration (min)' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'registration_count', 
      header: 'Registrations',
      render: (value) => <span className="registration-count">{String(value)}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Webinars</h1>
        <p className="page-subtitle">Manage your webinar events and schedules</p>
      </div>

      <div className="filters">
        <select 
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search webinars..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
        />

        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Webinar
        </button>

        <button className="btn btn-secondary" onClick={() => loadWebinars(filters)}>
          Refresh
        </button>
      </div>

      <DataTable
        data={webinars}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No webinars found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Webinar</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.title}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={createForm.scheduled_at}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, scheduled_at: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.duration_minutes}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                  min="15"
                  max="480"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Attendees</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.max_attendees || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, max_attendees: e.target.value ? Number(e.target.value) : null }))}
                  min="1"
                  max="10000"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={createForm.status}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Webinar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Webinar</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, title: e.target.value }) : null)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={editForm.scheduled_at}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, scheduled_at: e.target.value }) : null)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.duration_minutes}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, duration_minutes: Number(e.target.value) }) : null)}
                  min="15"
                  max="480"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Attendees</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.max_attendees || ''}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, max_attendees: e.target.value ? Number(e.target.value) : null }) : null)}
                  min="1"
                  max="10000"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as any }) : null)}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Webinar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}