import { useState, useEffect } from 'react';
import { get_incidents, create_incident, update_incident, delete_incident } from '../api-client';
import type { Incident, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [form, setForm] = useState<IncidentCreate>({
    title: '',
    description: null,
    severity: 'medium',
    system: '',
    assignee: null,
    reporter: null
  });
  const [filters, setFilters] = useState<IncidentListParams>({});
  const [selectedSeverities, setSelectedSeverities] = useState<IncidentSeverity[]>([]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    setFilters({ ...filters, severity: selectedSeverities.length > 0 ? selectedSeverities : undefined });
  }, [selectedSeverities]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_incidents(filters);
      setIncidents(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newIncident = await create_incident(form);
      setIncidents([...incidents, newIncident]);
      setShowModal(false);
      setForm({
        title: '',
        description: null,
        severity: 'medium',
        system: '',
        assignee: null,
        reporter: null
      });
      setToast('Incident created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIncident) return;
    try {
      const updated = await update_incident(editingIncident.id, form as IncidentUpdate);
      setIncidents(incidents.map(i => i.id === updated.id ? updated : i));
      setShowModal(false);
      setEditingIncident(null);
      setToast('Incident updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) return;
    try {
      await delete_incident(id);
      setIncidents(incidents.filter(i => i.id !== id));
      setToast('Incident deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (incident: Incident, status: IncidentStatus) => {
    try {
      const updated = await update_incident(incident.id, { status });
      setIncidents(incidents.map(i => i.id === updated.id ? updated : i));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSeverityChange = (severity: IncidentSeverity, checked: boolean) => {
    if (checked) {
      setSelectedSeverities([...selectedSeverities, severity]);
    } else {
      setSelectedSeverities(selectedSeverities.filter(s => s !== severity));
    }
  };

  const openCreateModal = () => {
    setEditingIncident(null);
    setForm({
      title: '',
      description: null,
      severity: 'medium',
      system: '',
      assignee: null,
      reporter: null
    });
    setShowModal(true);
  };

  const openEditModal = (incident: Incident) => {
    setEditingIncident(incident);
    setForm({
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      system: incident.system,
      assignee: incident.assignee,
      reporter: incident.reporter
    });
    setShowModal(true);
  };

  const columns: Column<Incident>[] = [
    {
      key: 'incident_number',
      header: 'Number',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'title',
      header: 'Title'
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)} 
          onChange={(e) => handleStatusChange(row, e.target.value as IncidentStatus)}
          className="form-select"
          style={{ minWidth: '120px' }}
        >
          {INCIDENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'system',
      header: 'System'
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (value) => value ? String(value) : <span className="text-muted">Unassigned</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            onClick={() => openEditModal(row)}
            className="btn btn-sm"
            title="Edit"
          >
            ✏️
          </button>
          <button 
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm"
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
        <h1 className="page-title">Incidents</h1>
        <p className="page-subtitle">Track and manage system incidents</p>
      </div>

      <div className="filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3>Filters</h3>
          <span>{openSections.filters ? '▼' : '▶'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Severity</label>
                <div className="checkbox-group">
                  {INCIDENT_SEVERITY_OPTIONS.map(severity => (
                    <div key={severity} className="checkbox-item">
                      <input 
                        type="checkbox"
                        id={severity}
                        checked={selectedSeverities.includes(severity)}
                        onChange={(e) => handleSeverityChange(severity, e.target.checked)}
                      />
                      <label htmlFor={severity}>{severity}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as IncidentStatus || undefined })}
                >
                  <option value="">All Statuses</option>
                  {INCIDENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">System</label>
                <input 
                  type="text"
                  className="form-input"
                  value={filters.system || ''}
                  onChange={(e) => setFilters({ ...filters, system: e.target.value || undefined })}
                  placeholder="Filter by system..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input 
                  type="text"
                  className="form-input"
                  value={filters.assignee || ''}
                  onChange={(e) => setFilters({ ...filters, assignee: e.target.value || undefined })}
                  placeholder="Filter by assignee..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Created After</label>
                <input 
                  type="date"
                  className="form-input"
                  value={filters.created_after ? filters.created_after.split('T')[0] : ''}
                  onChange={(e) => setFilters({ ...filters, created_after: e.target.value || undefined })}
                />
              </div>
            </div>
            <div className="filters-actions">
              <button onClick={() => {
                setFilters({});
                setSelectedSeverities([]);
              }} className="btn">
                Clear Filters
              </button>
              <button onClick={() => window.location.reload()} className="btn">
                🔄 Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incidents</h2>
          <button onClick={openCreateModal} className="btn btn-primary">
            + Add Incident
          </button>
        </div>
        
        <DataTable 
          data={incidents}
          columns={columns}
          loading={loading}
          emptyMessage="No incidents found."
        />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingIncident ? 'Edit Incident' : 'Create Incident'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={editingIncident ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-textarea"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Severity *</label>
                    <select 
                      className="form-select"
                      value={form.severity}
                      onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}
                      required
                    >
                      {INCIDENT_SEVERITY_OPTIONS.map(severity => (
                        <option key={severity} value={severity}>{severity}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">System *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.system}
                      onChange={(e) => setForm({ ...form, system: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.assignee || ''}
                      onChange={(e) => setForm({ ...form, assignee: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reporter</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.reporter || ''}
                      onChange={(e) => setForm({ ...form, reporter: e.target.value || null })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingIncident ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}