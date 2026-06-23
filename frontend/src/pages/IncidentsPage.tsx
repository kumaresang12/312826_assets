import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_incidents, list_services, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentSeverity, IncidentStatus, ServiceResponse } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>(() => ({
    status: searchParams.get('status') || undefined,
    severity: searchParams.get('severity') || undefined,
  }));
  const [showModal, setShowModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [form, setForm] = useState<IncidentCreate>({ service_id: '', title: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: IncidentListParams) => {
    setLoading(true);
    try {
      const [iData, sData] = await Promise.all([list_incidents(params), list_services({ page_size: 100 })]);
      setIncidents(iData.items);
      setTotal(iData.total);
      setServices(sData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_incident(form);
      setShowModal(false);
      setForm({ service_id: '', title: '', severity: 'medium' });
      setToast('Incident reported successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingIncident) return;
    setSaving(true);
    try {
      await update_incident(editingIncident.id, editForm);
      setEditingIncident(null);
      setToast('Incident updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (incident: IncidentResponse) => {
    if (!window.confirm(`Delete incident "${incident.title}"?`)) return;
    try {
      await delete_incident(incident.id);
      setToast('Incident deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      status: incident.status,
      resolution_notes: incident.resolution_notes,
    });
  };
  const getSeverityPillClass = (severity: IncidentSeverity) => {
    const map: Record<IncidentSeverity, string> = {
      critical: 'pill-red',
      high: 'pill-orange',
      medium: 'pill-yellow',
      low: 'pill-gray',
    };
    return map[severity] || 'pill-gray';
  };
  const getStatusPillClass = (status: IncidentStatus) => {
    const map: Record<IncidentStatus, string> = {
      open: 'pill-red',
      investigating: 'pill-yellow',
      resolved: 'pill-green',
      closed: 'pill-gray',
    };
    return map[status] || 'pill-gray';
  };
  const formatDate = (val?: string) => {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: '#', render: (val) => val || '-' },
    { key: 'title', header: 'Title' },
    { key: 'service_name', header: 'Service', render: (val) => val || '-' },
    {
      key: 'severity',
      header: 'Severity',
      render: (val) => <span className={`pill ${getSeverityPillClass(val as IncidentSeverity)}`}>{String(val)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(val as IncidentStatus)}`}>{String(val)}</span>,
    },
    { key: 'reported_at', header: 'Reported', render: (val) => formatDate(val as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      ),
    },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Report Incident</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search incidents..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.service_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, service_id: e.target.value || undefined }))}
        >
          <option value="">All Services</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, severity: e.target.value || undefined }))}
        >
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value || undefined }))}
        >
          <option value="">All Status</option>
          {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading incidents...</div>
      ) : (
        <DataTable data={incidents} columns={columns} keyField="id" onRowClick={(row) => openEdit(row)} />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Report Incident</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Service <span className="required">*</span></label>
                <select className="form-select" value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })}>
                  <option value="">Select service...</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.service_id || !form.title}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingIncident && (
        <div className="modal-overlay" onClick={() => setEditingIncident(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Incident</h3>
              <button className="modal-close" onClick={() => setEditingIncident(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as IncidentStatus })}>
                  {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingIncident(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}