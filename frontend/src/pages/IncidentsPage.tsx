import { useState, useEffect } from 'react';
import { get_incidents, create_incident, update_incident } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { IncidentResponse, IncidentRequest, IncidentListParams } from '../types';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../types';

function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({});
  const [createForm, setCreateForm] = useState<IncidentRequest>({
    title: '',
    description: '',
    system_id: '',
    category: 'performance',
    priority: 'p3',
    assigned_to: null,
    tags: []
  });
  const [editForm, setEditForm] = useState<IncidentRequest | null>(null);

  useEffect(() => {
    loadIncidents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const result = await get_incidents(filters);
      setIncidents(result.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newIncident = await create_incident(createForm);
      setIncidents(prev => [newIncident, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        system_id: '',
        category: 'performance',
        priority: 'p3',
        assigned_to: null,
        tags: []
      });
      setToast('Incident created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIncident || !editForm) return;
    
    try {
      const updatedIncident = await update_incident(editingIncident.id, editForm);
      setIncidents(prev => prev.map(inc => inc.id === updatedIncident.id ? updatedIncident : inc));
      setEditingIncident(null);
      setEditForm(null);
      setToast('Incident updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({
      title: incident.title,
      description: incident.description,
      system_id: incident.system_id,
      category: incident.category,
      priority: incident.priority,
      assigned_to: incident.assigned_to,
      tags: incident.tags
    });
  };

  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'system_id', header: 'System' },
    { key: 'category', header: 'Category' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'assigned_to', header: 'Assigned To' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="button button-secondary">
          Edit
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incidents</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="button button-primary"
          >
            + New Incident
          </button>
        </div>

        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
              className="input"
              placeholder="Search incidents..."
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <select
              value={filters.priority || ''}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">System ID</label>
            <input
              type="text"
              value={filters.system_id || ''}
              onChange={(e) => setFilters({ ...filters, system_id: e.target.value || undefined })}
              className="input"
              placeholder="System ID"
            />
          </div>
        </div>

        <DataTable
          data={incidents}
          columns={columns}
          loading={loading}
          emptyMessage="No incidents found"
        />
      </div>

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Incident</h3>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    className="textarea"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">System ID *</label>
                  <input
                    type="text"
                    required
                    value={createForm.system_id}
                    onChange={(e) => setCreateForm({ ...createForm, system_id: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    required
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                    className="select"
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as any })}
                    className="select"
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input
                    type="text"
                    value={createForm.assigned_to || ''}
                    onChange={(e) => setCreateForm({ ...createForm, assigned_to: e.target.value || null })}
                    className="input"
                    placeholder="UUID"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)} className="button button-secondary">
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Create Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingIncident && editForm && (
        <div className="modal" onClick={() => setEditingIncident(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Incident</h3>
              <button onClick={() => setEditingIncident(null)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="textarea"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">System ID *</label>
                  <input
                    type="text"
                    required
                    value={editForm.system_id}
                    onChange={(e) => setEditForm({ ...editForm, system_id: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    required
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
                    className="select"
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    required
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any })}
                    className="select"
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input
                    type="text"
                    value={editForm.assigned_to || ''}
                    onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value || null })}
                    className="input"
                    placeholder="UUID"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setEditingIncident(null)} className="button button-secondary">
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Update Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default IncidentsPage;