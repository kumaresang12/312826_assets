import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_incidents, create_incident, update_incident, delete_incident, execute_remediation, get_systems } from '../api-client'
import type { IncidentResponse, IncidentListParams, SystemResponse, CreateIncident, CreateRemediation } from '../types'
import { SEVERITY_OPTIONS, STATUS_OPTIONS, ACTION_TYPE_OPTIONS } from '../types'

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [systems, setSystems] = useState<SystemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<IncidentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRemediationModal, setShowRemediationModal] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<IncidentResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateIncident>({
    title: '',
    description: '',
    severity: 'P3',
    system_id: '',
    affected_components: '[]',
    business_impact: ''
  });
  const [remediationForm, setRemediationForm] = useState<CreateRemediation>({
    action_type: 'restart_service',
    action_name: '',
    parameters: '{}',
    requires_approval: false
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);

  const loadData = async (filterParams: IncidentListParams = {}) => {
    try {
      setLoading(true);
      const [incidentsData, systemsData] = await Promise.all([
        get_incidents(filterParams),
        get_systems()
      ]);
      setIncidents(incidentsData.items);
      setSystems(systemsData.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof IncidentListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...createForm,
        affected_components: createForm.affected_components ? JSON.parse(createForm.affected_components) : []
      };
      const newIncident = await create_incident(payload);
      setIncidents(prev => [newIncident, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ title: '', description: '', severity: 'P3', system_id: '', affected_components: '[]', business_impact: '' });
      setToast('Incident created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    try {
      const payload = {
        title: createForm.title,
        description: createForm.description,
        severity: createForm.severity,
        system_id: createForm.system_id,
        affected_components: createForm.affected_components ? JSON.parse(createForm.affected_components) : [],
        business_impact: createForm.business_impact
      };
      const updated = await update_incident(selectedIncident.id, payload);
      setIncidents(prev => prev.map(item => item.id === updated.id ? updated : item));
      setShowEditModal(false);
      setSelectedIncident(null);
      setToast('Incident updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) return;
    try {
      await delete_incident(id);
      setIncidents(prev => prev.filter(item => item.id !== id));
      setToast('Incident deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRemediationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    try {
      const payload = {
        action_type: remediationForm.action_type,
        action_name: remediationForm.action_name,
        parameters: remediationForm.parameters ? JSON.parse(remediationForm.parameters) : {},
        requires_approval: remediationForm.requires_approval
      };
      await execute_remediation(selectedIncident.id, payload);
      setShowRemediationModal(false);
      setSelectedIncident(null);
      setRemediationForm({ action_type: 'restart_service', action_name: '', parameters: '{}', requires_approval: false });
      setToast('Remediation executed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (incident: IncidentResponse) => {
    setSelectedIncident(incident);
    setCreateForm({
      title: incident.title,
      description: incident.description || '',
      severity: incident.severity,
      system_id: incident.system_id,
      affected_components: JSON.stringify(incident.affected_components || []),
      business_impact: incident.business_impact || ''
    });
    setShowEditModal(true);
  };

  const openRemediationModal = (incident: IncidentResponse) => {
    setSelectedIncident(incident);
    setShowRemediationModal(true);
  };

  const getSeverityClass = (severity: string) => `badge badge-${severity.toLowerCase()}`;
  const getStatusClass = (status: string) => `badge badge-${status}`;

  const columns = [
    { key: 'incident_number' as keyof IncidentResponse, header: 'Number' },
    { key: 'title' as keyof IncidentResponse, header: 'Title' },
    { 
      key: 'severity' as keyof IncidentResponse, 
      header: 'Severity',
      render: (value: IncidentResponse[keyof IncidentResponse], row: IncidentResponse) => <span className={getSeverityClass(value as string)}>{value as string}</span>
    },
    { 
      key: 'status' as keyof IncidentResponse, 
      header: 'Status',
      render: (value: IncidentResponse[keyof IncidentResponse], row: IncidentResponse) => <span className={getStatusClass(value as string)}>{value as string}</span>
    },
    { key: 'system_name' as keyof IncidentResponse, header: 'System' },
    { 
      key: 'created_at' as keyof IncidentResponse, 
      header: 'Created',
      render: (value: IncidentResponse[keyof IncidentResponse], row: IncidentResponse) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id' as keyof IncidentResponse,
      header: 'Actions',
      render: (value: IncidentResponse[keyof IncidentResponse], row: IncidentResponse) => (
        <div className="table-actions">
          <button onClick={() => navigate(`/incidents/${row.id}`)} className="btn btn-sm btn-secondary">
            Details
          </button>
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => openRemediationModal(row)} className="btn btn-sm btn-warning">
            Remediation
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-sm btn-danger">
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <p className="page-subtitle">Manage system incidents and responses</p>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Create Incident
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search incidents..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Severity</label>
            <select
              className="form-select"
              value={filters.severity || ''}
              onChange={(e) => handleFilterChange('severity', e.target.value)}
            >
              <option value="">All</option>
              {SEVERITY_OPTIONS.map(severity => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">System</label>
            <select
              className="form-select"
              value={filters.system || ''}
              onChange={(e) => handleFilterChange('system', e.target.value)}
            >
              <option value="">All</option>
              {systems.map(system => (
                <option key={system.id} value={system.id}>{system.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={incidents}
        columns={columns}
        loading={loading}
        emptyMessage="No incidents found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Incident</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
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
                <label className="form-label">System *</label>
                <select
                  className="form-select"
                  value={createForm.system_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_id: e.target.value }))}
                  required
                >
                  <option value="">Select System</option>
                  {systems.map(system => (
                    <option key={system.id} value={system.id}>{system.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Affected Components (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={createForm.affected_components}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, affected_components: e.target.value }))}
                  placeholder='["component1", "component2"]'
                />
              </div>
              <div className="form-group">
                <label className="form-label">Business Impact</label>
                <textarea
                  className="form-textarea"
                  value={createForm.business_impact}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, business_impact: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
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

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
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
                <label className="form-label">System *</label>
                <select
                  className="form-select"
                  value={createForm.system_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_id: e.target.value }))}
                  required
                >
                  <option value="">Select System</option>
                  {systems.map(system => (
                    <option key={system.id} value={system.id}>{system.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Affected Components (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={createForm.affected_components}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, affected_components: e.target.value }))}
                  placeholder='["component1", "component2"]'
                />
              </div>
              <div className="form-group">
                <label className="form-label">Business Impact</label>
                <textarea
                  className="form-textarea"
                  value={createForm.business_impact}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, business_impact: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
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
              <h2 className="modal-title">Execute Remediation</h2>
              <button onClick={() => setShowRemediationModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleRemediationSubmit}>
              <div className="form-group">
                <label className="form-label">Action Type *</label>
                <select
                  className="form-select"
                  value={remediationForm.action_type}
                  onChange={(e) => setRemediationForm(prev => ({ ...prev, action_type: e.target.value as any }))}
                  required
                >
                  {ACTION_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Action Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={remediationForm.action_name}
                  onChange={(e) => setRemediationForm(prev => ({ ...prev, action_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parameters (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={remediationForm.parameters}
                  onChange={(e) => setRemediationForm(prev => ({ ...prev, parameters: e.target.value }))}
                  placeholder='{"key": "value"}'
                />
              </div>
              <div className="form-group">
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={remediationForm.requires_approval}
                    onChange={(e) => setRemediationForm(prev => ({ ...prev, requires_approval: e.target.checked }))}
                  />
                  <label>Requires Approval</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowRemediationModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-warning">
                  Execute Remediation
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