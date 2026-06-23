import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_service, update_service, list_validations, list_incidents, create_validation, create_incident } from '../api-client';
import type { ServiceResponse, ServiceUpdate, ServiceStatus, ValidationResponse, ValidationCreate, IncidentResponse, IncidentCreate, IncidentSeverity } from '../types';
import { SERVICE_STATUS_OPTIONS, INCIDENT_SEVERITY_OPTIONS } from '../types';
export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [editForm, setEditForm] = useState<ServiceUpdate>({});
  const [validationForm, setValidationForm] = useState<ValidationCreate>({ service_id: '', run_date: new Date().toISOString().slice(0, 16) });
  const [incidentForm, setIncidentForm] = useState<IncidentCreate>({ service_id: '', title: '', severity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [svc, valData, incData] = await Promise.all([
        get_service(id),
        list_validations({ service_id: id, page_size: 10 }),
        list_incidents({ service_id: id, page_size: 10 }),
      ]);
      setService(svc);
      setValidations(valData.items);
      setIncidents(incData.items);
      setValidationForm((prev) => ({ ...prev, service_id: id }));
      setIncidentForm((prev) => ({ ...prev, service_id: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const openEdit = () => {
    if (!service) return;
    setEditForm({
      name: service.name,
      description: service.description,
      wave: service.wave,
      migration_lead: service.migration_lead,
      status: service.status,
      java_repo_url: service.java_repo_url,
      python_repo_url: service.python_repo_url,
      licensing_cost_annual: service.licensing_cost_annual,
      actual_savings_realized: service.actual_savings_realized,
      target_cutover_date: service.target_cutover_date,
      actual_cutover_date: service.actual_cutover_date,
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_service(id, editForm);
      setService(updated);
      setShowEditModal(false);
      setToast('Service updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateValidation = async () => {
    setSaving(true);
    try {
      await create_validation(validationForm);
      setShowValidationModal(false);
      setValidationForm({ service_id: id || '', run_date: new Date().toISOString().slice(0, 16) });
      setToast('Validation added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateIncident = async () => {
    setSaving(true);
    try {
      await create_incident(incidentForm);
      setShowIncidentModal(false);
      setIncidentForm({ service_id: id || '', title: '', severity: 'medium' });
      setToast('Incident reported');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPillClass = (status: ServiceStatus) => {
    const map: Record<ServiceStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      parallel_running: 'pill-yellow',
      cutover: 'pill-orange',
      completed: 'pill-green',
      rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return '-';
    return '$' + val.toLocaleString();
  };
  const formatDate = (val?: string) => {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const formatDateTime = (val?: string) => {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading service details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!service) return <div className="error-message">Service not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="detail-title">{service.name}</h1>
          <span className={`pill ${getStatusPillClass(service.status)}`}>{service.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Service</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">{service.wave}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration Lead</div>
            <div className="detail-value">{service.migration_lead}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Annual Licensing Cost</div>
            <div className="detail-value">{formatCurrency(service.licensing_cost_annual)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Savings Realized</div>
            <div className="detail-value">{formatCurrency(service.actual_savings_realized)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Cutover</div>
            <div className="detail-value">{formatDate(service.target_cutover_date)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Cutover</div>
            <div className="detail-value">{formatDate(service.actual_cutover_date)}</div>
          </div>
        </div>
        {service.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <p style={{ color: 'var(--text-secondary)' }}>{service.description}</p>
          </div>
        )}
        <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
          {service.java_repo_url && (
            <a href={service.java_repo_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">Java Repo</a>
          )}
          {service.python_repo_url && (
            <a href={service.python_repo_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">Python Repo</a>
          )}
        </div>
      </div>
      <div className="section-header">
        <h3 className="section-title">Recent Validations</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowValidationModal(true)}>+ Add Validation</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem', padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Run Date</th>
              <th>Result</th>
              <th>Pylint</th>
              <th>Unit Coverage</th>
              <th>Contract Tests</th>
            </tr>
          </thead>
          <tbody>
            {validations.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem' }}>No validations recorded</td></tr>
            ) : (
              validations.map((v) => (
                <tr key={v.id}>
                  <td>{formatDateTime(v.run_date)}</td>
                  <td><span className={`pill ${v.result === 'passed' ? 'pill-green' : v.result === 'failed' ? 'pill-red' : 'pill-yellow'}`}>{v.result}</span></td>
                  <td>{v.pylint_score ?? '-'}</td>
                  <td>{v.test_coverage_unit !== undefined ? `${v.test_coverage_unit}%` : '-'}</td>
                  <td>{v.contract_tests_passed === true ? '✓' : v.contract_tests_passed === false ? '✗' : '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="section-header">
        <h3 className="section-title">Recent Incidents</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowIncidentModal(true)}>+ Report Incident</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Title</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Reported</th>
            </tr>
          </thead>
          <tbody>
            {incidents.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem' }}>No incidents reported</td></tr>
            ) : (
              incidents.map((inc) => (
                <tr key={inc.id}>
                  <td>{inc.incident_number || '-'}</td>
                  <td>{inc.title}</td>
                  <td><span className={`pill ${inc.severity === 'critical' ? 'pill-red' : inc.severity === 'high' ? 'pill-orange' : inc.severity === 'medium' ? 'pill-yellow' : 'pill-gray'}`}>{inc.severity}</span></td>
                  <td><span className={`pill ${inc.status === 'open' ? 'pill-red' : inc.status === 'investigating' ? 'pill-yellow' : inc.status === 'resolved' ? 'pill-green' : 'pill-gray'}`}>{inc.status}</span></td>
                  <td>{formatDateTime(inc.reported_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || 1} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Lead</label>
                <input className="form-input" value={editForm.migration_lead || ''} onChange={(e) => setEditForm({ ...editForm, migration_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ServiceStatus })}>
                  {SERVICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Licensing Cost</label>
                <input type="number" className="form-input" value={editForm.licensing_cost_annual || ''} onChange={(e) => setEditForm({ ...editForm, licensing_cost_annual: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Savings Realized</label>
                <input type="number" className="form-input" value={editForm.actual_savings_realized || ''} onChange={(e) => setEditForm({ ...editForm, actual_savings_realized: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Cutover Date</label>
                <input type="date" className="form-input" value={editForm.target_cutover_date || ''} onChange={(e) => setEditForm({ ...editForm, target_cutover_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Cutover Date</label>
                <input type="date" className="form-input" value={editForm.actual_cutover_date || ''} onChange={(e) => setEditForm({ ...editForm, actual_cutover_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showValidationModal && (
        <div className="modal-overlay" onClick={() => setShowValidationModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Validation</h3>
              <button className="modal-close" onClick={() => setShowValidationModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Run Date <span className="required">*</span></label>
                <input type="datetime-local" className="form-input" value={validationForm.run_date} onChange={(e) => setValidationForm({ ...validationForm, run_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pylint Score (0-10)</label>
                <input type="number" step="0.1" min="0" max="10" className="form-input" value={validationForm.pylint_score || ''} onChange={(e) => setValidationForm({ ...validationForm, pylint_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={validationForm.test_coverage_unit || ''} onChange={(e) => setValidationForm({ ...validationForm, test_coverage_unit: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={validationForm.contract_tests_passed || false} onChange={(e) => setValidationForm({ ...validationForm, contract_tests_passed: e.target.checked })} />
                <label className="form-label" style={{ margin: 0 }}>Contract Tests Passed</label>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={validationForm.notes || ''} onChange={(e) => setValidationForm({ ...validationForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowValidationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateValidation} disabled={saving || !validationForm.run_date}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showIncidentModal && (
        <div className="modal-overlay" onClick={() => setShowIncidentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Report Incident</h3>
              <button className="modal-close" onClick={() => setShowIncidentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={incidentForm.title} onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={incidentForm.description || ''} onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={incidentForm.severity} onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={incidentForm.reported_by || ''} onChange={(e) => setIncidentForm({ ...incidentForm, reported_by: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowIncidentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateIncident} disabled={saving || !incidentForm.title}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}