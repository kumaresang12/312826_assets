import { useState, useEffect } from 'react'
import { get_incidents, create_incident, update_incident, execute_remediation } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, RemediationExecute } from '../types'
import { INCIDENT_STATUS_OPTIONS, SEVERITY_OPTIONS, SAP_DOMAIN_OPTIONS, ACTION_TYPE_OPTIONS } from '../types'

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRemediationModal, setShowRemediationModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  });
  const [openSections, setOpenSections] = useState({ filters: true });
  const [createForm, setCreateForm] = useState<IncidentCreate>({
    title: '',
    description: '',
    severity: 'P3',
    sap_domain: 'Dialog',
    source_system_id: '',
    tags: []
  });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [remediationForm, setRemediationForm] = useState<RemediationExecute>({
    action_type: 'restart_service',
    parameters: {},
    requires_approval: false
  });

  const loadIncidents = async (params: IncidentListParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_incidents(params);
      setIncidents(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newIncident = await create_incident(createForm);
      setIncidents(prev => [newIncident, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        severity: 'P3',
        sap_domain: 'Dialog',
        source_system_id: '',
        tags: []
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
      const updated = await update_incident(editingIncident.id, editForm);
      setIncidents(prev => prev.map(inc => inc.id === updated.id ? updated : inc));
      setShowEditModal(false);
      setEditingIncident(null);
      setEditForm({});
      setToast('Incident updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleExecuteRemediation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId) return;
    try {
      await execute_remediation(selectedIncidentId, remediationForm);
      setShowRemediationModal(false);
      setSelectedIncidentId(null);
      setRemediationForm({
        action_type: 'restart_service',
        parameters: {},
        requires_approval: false
      });
      setToast('Remediation action initiated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({
      status: incident.status,
      assigned_to: incident.assigned_to,
      resolution_notes: incident.resolution_notes || '',
      tags: incident.tags
    });
    setShowEditModal(true);
  };

  const openRemediationModal = (incidentId: string) => {
    setSelectedIncidentId(incidentId);
    setShowRemediationModal(true);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const formatConfidence = (score: number | null | undefined) => {
    if (!score) return 'N/A';
    const percentage = Math.round(score * 100);
    const color = percentage >= 85 ? 'var(--success-color)' : percentage >= 70 ? 'var(--warning-color)' : 'var(--error-color)';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div 
            className="progress-fill" 
            style={{ 
              width: `${percentage}%`, 
              backgroundColor: color 
            }}
          />
        </div>
        <span>{percentage}%</span>
      </div>
    );
  };

  const columns: Column<IncidentResponse>[] = [
    {
      key: 'severity',
      header: 'Severity',
      render: (value) => <span className={`status-pill severity-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { key: 'title', header: 'Title' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${String(value)}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'sap_domain', header: 'SAP Domain' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    { key: 'assigned_to', header: 'Assigned To', render: (value) => String(value || 'Unassigned') },
    {
      key: 'confidence_score',
      header: 'Confidence',
      render: (value, row) => formatConfidence(row.confidence_score)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => openRemediationModal(row.id)}>
            Execute Remediation
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <p className="page-subtitle">Monitor and manage SAP system incidents</p>
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
          <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▶</span>
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                multiple 
                className="form-select"
                value={filters.status || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, status: values as any }));
                }}
              >
                {INCIDENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Severity</label>
              <select 
                multiple 
                className="form-select"
                value={filters.severity || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, severity: values as any }));
                }}
              >
                {SEVERITY_OPTIONS.map(severity => (
                  <option key={severity} value={severity}>{severity}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">SAP Domain</label>
              <select 
                multiple 
                className="form-select"
                value={filters.sap_domain || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, sap_domain: values as any }));
                }}
              >
                {SAP_DOMAIN_OPTIONS.map(domain => (
                  <option key={domain} value={domain}>{domain}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incidents</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Incident
          </button>
        </div>
        <DataTable
          data={incidents}
          columns={columns}
          loading={loading}
          emptyMessage="No incidents found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Incident</h3>
            </div>
            <form className="modal-content" onSubmit={handleCreate}>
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
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Severity *</label>
                <select
                  className="form-select"
                  value={createForm.severity}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, severity: e.target.value as any }))}
                  required
                >
                  {SEVERITY_OPTIONS.map(severity => (
                    <option key={severity} value={severity}>{severity}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">SAP Domain *</label>
                <select
                  className="form-select"
                  value={createForm.sap_domain}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, sap_domain: e.target.value as any }))}
                  required
                >
                  {SAP_DOMAIN_OPTIONS.map(domain => (
                    <option key={domain} value={domain}>{domain}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source System ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.source_system_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, source_system_id: e.target.value }))}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingIncident && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Incident</h3>
            </div>
            <form className="modal-content" onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {INCIDENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, resolution_notes: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRemediationModal && (
        <div className="modal-overlay" onClick={() => setShowRemediationModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Execute Remediation</h3>
            </div>
            <form className="modal-content" onSubmit={handleExecuteRemediation}>
              <div className="form-group">
                <label className="form-label">Action Type *</label>
                <select
                  className="form-select"
                  value={remediationForm.action_type}
                  onChange={(e) => setRemediationForm(prev => ({ ...prev, action_type: e.target.value as any }))}
                  required
                >
                  {ACTION_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Parameters (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(remediationForm.parameters || {}, null, 2)}
                  onChange={(e) => {
                    try {
                      const params = JSON.parse(e.target.value);
                      setRemediationForm(prev => ({ ...prev, parameters: params }));
                    } catch {
                      // Invalid JSON, ignore
                    }
                  }}
                />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={remediationForm.requires_approval}
                    onChange={(e) => setRemediationForm(prev => ({ ...prev, requires_approval: e.target.checked }))}
                  />
                  <span className="form-label">Requires Approval</span>
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRemediationModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Execute Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}