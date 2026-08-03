import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_incidents, list_deployments, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, DeploymentResponse, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: '',
    severity: (searchParams.get('severity') as IncidentSeverity) || undefined,
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<IncidentResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<IncidentCreate>({ title: '', deployment_id: '', severity: 'P2' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  useEffect(() => {
    const loadDeployments = async () => {
      try {
        const data = await list_deployments({ page_size: 100 });
        setDeployments(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadDeployments();
  }, []);
  const loadIncidents = async (params: IncidentListParams) => {
    try {
      setLoading(true);
      const data = await list_incidents(params);
      setIncidents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadIncidents(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      setSubmitting(true);
      await create_incident(createForm);
      showToast('Incident created', 'success');
      setShowCreateModal(false);
      setCreateForm({ title: '', deployment_id: '', severity: 'P2' });
      loadIncidents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedIncident) return;
    try {
      setSubmitting(true);
      await update_incident(selectedIncident.id, editForm);
      showToast('Incident updated', 'success');
      setShowEditModal(false);
      setSelectedIncident(null);
      loadIncidents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(id);
      showToast('Incident deleted', 'success');
      loadIncidents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSeverityChange = async (incident: IncidentResponse, newSeverity: IncidentSeverity) => {
    try {
      await update_incident(incident.id, { severity: newSeverity });
      showToast('Severity updated', 'success');
      loadIncidents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (incident: IncidentResponse, newStatus: IncidentStatus) => {
    try {
      await update_incident(incident.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadIncidents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (inc: IncidentResponse) => {
    setSelectedIncident(inc);
    setEditForm({
      title: inc.title,
      severity: inc.severity,
      status: inc.status,
      description: inc.description,
      assignee: inc.assignee,
      resolution_notes: inc.resolution_notes
    });
    setShowEditModal(true);
  };
  const getSeverityClass = (s: string) => {
    const map: Record<string, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
    return map[s] || 'pill-gray';
  };
  const getStatusClass = (s: string) => {
    const map: Record<string, string> = { open: 'pill-red', investigating: 'pill-orange', mitigated: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
    return map[s] || 'pill-gray';
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Incidents</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Incident</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search title or number..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-input" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: (e.target.value as IncidentSeverity) || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as IncidentStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="icon-btn" onClick={() => loadIncidents(filters)} title="Refresh">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
        </button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No incidents found</div>
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowCreateModal(true)}>Create Incident</button>
          </div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Incident #</th>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Deployment</th>
                  <th>Assignee</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map(inc => (
                  <tr key={inc.id}>
                    <td>{inc.incident_number}</td>
                    <td><strong>{inc.title}</strong></td>
                    <td><SeverityDropdown severity={inc.severity} onChange={s => handleSeverityChange(inc, s)} /></td>
                    <td><StatusDropdown status={inc.status} onChange={s => handleStatusChange(inc, s)} /></td>
                    <td>{inc.deployment_version}</td>
                    <td>{inc.assignee || '-'}</td>
                    <td>{formatDate(inc.created_at)}</td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" onClick={() => openEditModal(inc)} title="Edit">
                          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button className="icon-btn danger" onClick={() => handleDelete(inc.id)} title="Delete">
                          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <div className="pagination-info">Showing {incidents.length} of {total} incidents</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '0 12px', fontSize: 14 }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Incident</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Deployment</label>
                <select className="form-input" value={createForm.deployment_id} onChange={e => setCreateForm(f => ({ ...f, deployment_id: e.target.value }))}>
                  <option value="">Select deployment...</option>
                  {deployments.map(d => <option key={d.id} value={d.id}>{d.deployment_number} - {d.version}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-input" value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>
                  {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={createForm.assignee || ''} onChange={e => setCreateForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.title || !createForm.deployment_id}>
                {submitting ? 'Creating...' : 'Create Incident'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedIncident && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Incident</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-input" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>
                  {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as IncidentStatus }))}>
                  {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-input" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function SeverityDropdown({ severity, onChange }: { severity: IncidentSeverity; onChange: (s: IncidentSeverity) => void }) {
  const [open, setOpen] = useState(false);
  const getSeverityClass = (s: string) => {
    const map: Record<string, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
    return map[s] || 'pill-gray';
  };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <span className={`pill ${getSeverityClass(severity)}`} onClick={() => setOpen(!open)}>{severity}</span>
      {open && (
        <div className="inline-dropdown">
          {INCIDENT_SEVERITY_OPTIONS.map(s => (
            <div key={s} className="inline-dropdown-item" onClick={() => { onChange(s); setOpen(false); }}>{s}</div>
          ))}
        </div>
      )}
    </div>
  );
}
function StatusDropdown({ status, onChange }: { status: IncidentStatus; onChange: (s: IncidentStatus) => void }) {
  const [open, setOpen] = useState(false);
  const getStatusClass = (s: string) => {
    const map: Record<string, string> = { open: 'pill-red', investigating: 'pill-orange', mitigated: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
    return map[s] || 'pill-gray';
  };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <span className={`pill ${getStatusClass(status)}`} onClick={() => setOpen(!open)}>{status}</span>
      {open && (
        <div className="inline-dropdown">
          {INCIDENT_STATUS_OPTIONS.map(s => (
            <div key={s} className="inline-dropdown-item" onClick={() => { onChange(s); setOpen(false); }}>{s}</div>
          ))}
        </div>
      )}
    </div>
  );
}