import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workload, update_workload, list_validations, create_validation, update_validation, delete_validation, list_configurations, create_configuration, update_configuration, delete_configuration } from '../api-client';
import { WAVE_OPTIONS, WORKLOAD_STATUS_OPTIONS, MIGRATION_PATTERN_OPTIONS, VALIDATION_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS, DOC_TYPE_OPTIONS } from '../types';
import type { WorkloadResponse, WorkloadUpdate, ValidationResponse, ValidationCreate, ValidationUpdate, ConfigurationResponse, ConfigurationCreate, ConfigurationUpdate, Wave, WorkloadStatus, MigrationPattern, ValidationType, ValidationStatus, DocType } from '../types';
function getStatusPill(status: WorkloadStatus) {
  const colors: Record<WorkloadStatus, string> = { pending: 'gray', in_progress: 'blue', validating: 'yellow', completed: 'green', failed: 'red' };
  return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getValidationStatusPill(status: ValidationStatus) {
  const colors: Record<ValidationStatus, string> = { not_started: 'gray', in_progress: 'blue', passed: 'green', failed: 'red', blocked: 'orange' };
  return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getDocTypePill(docType: DocType) {
  const colors: Record<DocType, string> = { iac_template: 'blue', network_diagram: 'green', security_policy: 'red', runbook: 'yellow', compliance_report: 'purple' };
  return <span className={`pill pill-${colors[docType]}`}>{docType.replace('_', ' ')}</span>;
}
export default function WorkloadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workload, setWorkload] = useState<WorkloadResponse | null>(null);
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [configurations, setConfigurations] = useState<ConfigurationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [workloadForm, setWorkloadForm] = useState<WorkloadUpdate>({});
  const [valModalOpen, setValModalOpen] = useState(false);
  const [editingVal, setEditingVal] = useState<ValidationResponse | null>(null);
  const [valForm, setValForm] = useState<ValidationCreate>({ workload_id: '', validation_type: 'performance', title: '' });
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ConfigurationResponse | null>(null);
  const [configForm, setConfigForm] = useState<ConfigurationCreate>({ workload_id: '', doc_type: 'iac_template', title: '', content: '', version: '1.0' });
  const [saving, setSaving] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [w, v, c] = await Promise.all([
        get_workload(id),
        list_validations({ workload_id: id }),
        list_configurations({ workload_id: id }),
      ]);
      setWorkload(w);
      setValidations(v.items);
      setConfigurations(c.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const openEditWorkload = () => {
    if (!workload) return;
    setWorkloadForm({
      name: workload.name,
      description: workload.description || '',
      wave: workload.wave,
      status: workload.status,
      migration_pattern: workload.migration_pattern,
      source_system: workload.source_system,
      source_details: workload.source_details || '',
      target_service: workload.target_service,
      target_region: workload.target_region,
      target_date: workload.target_date || '',
      assigned_team: workload.assigned_team || '',
      notes: workload.notes || '',
    });
    setEditModalOpen(true);
  };
  const saveWorkload = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_workload(id, workloadForm);
      showToast('Workload updated', 'success');
      setEditModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openCreateValidation = () => {
    setEditingVal(null);
    setValForm({ workload_id: id!, validation_type: 'performance', title: '' });
    setValModalOpen(true);
  };
  const openEditValidation = (v: ValidationResponse) => {
    setEditingVal(v);
    setValForm({ workload_id: v.workload_id, validation_type: v.validation_type, title: v.title, description: v.description || '', acceptance_criteria: v.acceptance_criteria || '', scheduled_date: v.scheduled_date || '', assigned_to: v.assigned_to || '' });
    setValModalOpen(true);
  };
  const saveValidation = async () => {
    setSaving(true);
    try {
      if (editingVal) {
        const updateData: ValidationUpdate = {
          ...valForm,
          status: (document.getElementById('val-status') as HTMLSelectElement)?.value as ValidationStatus,
          completed_date: (document.getElementById('val-completed') as HTMLInputElement)?.value || undefined,
          result_notes: (document.getElementById('val-notes') as HTMLTextAreaElement)?.value || undefined,
        };
        await update_validation(editingVal.id, updateData);
        showToast('Validation updated', 'success');
      } else {
        await create_validation(valForm);
        showToast('Validation created', 'success');
      }
      setValModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteValidation = async (vid: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try {
      await delete_validation(vid);
      showToast('Validation deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openCreateConfig = () => {
    setEditingConfig(null);
    setConfigForm({ workload_id: id!, doc_type: 'iac_template', title: '', content: '', version: '1.0' });
    setConfigModalOpen(true);
  };
  const openEditConfig = (c: ConfigurationResponse) => {
    setEditingConfig(c);
    setConfigForm({ workload_id: c.workload_id, doc_type: c.doc_type, title: c.title, content: c.content, version: c.version });
    setConfigModalOpen(true);
  };
  const saveConfig = async () => {
    setSaving(true);
    try {
      if (editingConfig) {
        const updateData: ConfigurationUpdate = { doc_type: configForm.doc_type, title: configForm.title, content: configForm.content, version: configForm.version };
        await update_configuration(editingConfig.id, updateData);
        showToast('Configuration updated', 'success');
      } else {
        await create_configuration(configForm);
        showToast('Configuration created', 'success');
      }
      setConfigModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteConfig = async (cid: string) => {
    if (!window.confirm('Delete this configuration?')) return;
    try {
      await delete_configuration(cid);
      showToast('Configuration deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!workload) return <div className="card">Workload not found</div>;
  return (
    <div>
      <div className="back-btn" onClick={() => navigate('/workloads')}>← Back to Workloads</div>
      <div className="page-header">
        <h1 className="page-title">{workload.name}</h1>
        <button className="btn btn-primary" onClick={openEditWorkload}>Edit Workload</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Workload ID</div><div className="detail-value">{workload.workload_number}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(workload.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{workload.wave.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Migration Pattern</div><div className="detail-value">{workload.migration_pattern}</div></div>
          <div className="detail-item"><div className="detail-label">Source System</div><div className="detail-value">{workload.source_system}</div></div>
          <div className="detail-item"><div className="detail-label">Target Service</div><div className="detail-value">{workload.target_service}</div></div>
          <div className="detail-item"><div className="detail-label">Target Region</div><div className="detail-value">{workload.target_region}</div></div>
          <div className="detail-item"><div className="detail-label">Target Date</div><div className="detail-value">{workload.target_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned Team</div><div className="detail-value">{workload.assigned_team || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Validations</div><div className="detail-value">{workload.passed_validations}/{workload.validation_count} passed</div></div>
        </div>
        {workload.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><p style={{ color: 'var(--text-secondary)' }}>{workload.description}</p></div>}
        {workload.notes && <div style={{ marginTop: '1rem' }}><div className="detail-label">Notes</div><p style={{ color: 'var(--text-secondary)' }}>{workload.notes}</p></div>}
      </div>
      <div className="section-header">
        <h2 className="section-title">Validations ({validations.length})</h2>
        <button className="btn btn-sm btn-primary" onClick={openCreateValidation}>+ Add Validation</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1.5rem' }}>
        {validations.length === 0 ? (
          <div className="empty-state">No validations yet.</div>
        ) : (
          <table className="data-table">
            <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Scheduled</th><th>Assigned To</th><th>Actions</th></tr></thead>
            <tbody>
              {validations.map(v => (
                <tr key={v.id}>
                  <td>{v.title}</td>
                  <td>{v.validation_type.replace('_', ' ')}</td>
                  <td>{getValidationStatusPill(v.status)}</td>
                  <td>{v.scheduled_date || '-'}</td>
                  <td>{v.assigned_to || '-'}</td>
                  <td className="table-actions">
                    <button className="icon-btn" onClick={() => openEditValidation(v)} title="Edit">✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDeleteValidation(v.id)} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="section-header">
        <h2 className="section-title">Configurations ({configurations.length})</h2>
        <button className="btn btn-sm btn-primary" onClick={openCreateConfig}>+ Add Configuration</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {configurations.length === 0 ? (
          <div className="empty-state">No configurations yet.</div>
        ) : (
          <table className="data-table">
            <thead><tr><th>Title</th><th>Type</th><th>Version</th><th>Updated</th><th>Actions</th></tr></thead>
            <tbody>
              {configurations.map(c => (
                <tr key={c.id}>
                  <td>{c.title}</td>
                  <td>{getDocTypePill(c.doc_type)}</td>
                  <td>{c.version}</td>
                  <td>{new Date(c.updated_at).toLocaleDateString()}</td>
                  <td className="table-actions">
                    <button className="icon-btn" onClick={() => openEditConfig(c)} title="Edit">✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDeleteConfig(c.id)} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Workload</h3><button className="icon-btn" onClick={() => setEditModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input type="text" className="form-input" value={workloadForm.name || ''} onChange={e => setWorkloadForm({ ...workloadForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={workloadForm.description || ''} onChange={e => setWorkloadForm({ ...workloadForm, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={workloadForm.wave || ''} onChange={e => setWorkloadForm({ ...workloadForm, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={workloadForm.status || ''} onChange={e => setWorkloadForm({ ...workloadForm, status: e.target.value as WorkloadStatus })}>{WORKLOAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Migration Pattern</label><select className="form-select" value={workloadForm.migration_pattern || ''} onChange={e => setWorkloadForm({ ...workloadForm, migration_pattern: e.target.value as MigrationPattern })}>{MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Source System</label><input type="text" className="form-input" value={workloadForm.source_system || ''} onChange={e => setWorkloadForm({ ...workloadForm, source_system: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Target Service</label><input type="text" className="form-input" value={workloadForm.target_service || ''} onChange={e => setWorkloadForm({ ...workloadForm, target_service: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Target Region</label><input type="text" className="form-input" value={workloadForm.target_region || ''} onChange={e => setWorkloadForm({ ...workloadForm, target_region: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-input" value={workloadForm.target_date || ''} onChange={e => setWorkloadForm({ ...workloadForm, target_date: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Assigned Team</label><input type="text" className="form-input" value={workloadForm.assigned_team || ''} onChange={e => setWorkloadForm({ ...workloadForm, assigned_team: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={workloadForm.notes || ''} onChange={e => setWorkloadForm({ ...workloadForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveWorkload} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {valModalOpen && (
        <div className="modal-overlay" onClick={() => setValModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editingVal ? 'Edit Validation' : 'Add Validation'}</h3><button className="icon-btn" onClick={() => setValModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" value={valForm.title} onChange={e => setValForm({ ...valForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={valForm.validation_type} onChange={e => setValForm({ ...valForm, validation_type: e.target.value as ValidationType })}>{VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              {editingVal && <div className="form-group"><label className="form-label">Status</label><select id="val-status" className="form-select" defaultValue={editingVal.status}>{VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>}
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={valForm.description || ''} onChange={e => setValForm({ ...valForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Acceptance Criteria</label><textarea className="form-textarea" value={valForm.acceptance_criteria || ''} onChange={e => setValForm({ ...valForm, acceptance_criteria: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Scheduled Date</label><input type="date" className="form-input" value={valForm.scheduled_date || ''} onChange={e => setValForm({ ...valForm, scheduled_date: e.target.value })} /></div>
                {editingVal && <div className="form-group"><label className="form-label">Completed Date</label><input id="val-completed" type="date" className="form-input" defaultValue={editingVal.completed_date || ''} /></div>}
              </div>
              <div className="form-group"><label className="form-label">Assigned To</label><input type="text" className="form-input" value={valForm.assigned_to || ''} onChange={e => setValForm({ ...valForm, assigned_to: e.target.value })} /></div>
              {editingVal && <div className="form-group"><label className="form-label">Result Notes</label><textarea id="val-notes" className="form-textarea" defaultValue={editingVal.result_notes || ''} /></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setValModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveValidation} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {configModalOpen && (
        <div className="modal-overlay" onClick={() => setConfigModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editingConfig ? 'Edit Configuration' : 'Add Configuration'}</h3><button className="icon-btn" onClick={() => setConfigModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" value={configForm.title} onChange={e => setConfigForm({ ...configForm, title: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={configForm.doc_type} onChange={e => setConfigForm({ ...configForm, doc_type: e.target.value as DocType })}>{DOC_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Version</label><input type="text" className="form-input" value={configForm.version || ''} onChange={e => setConfigForm({ ...configForm, version: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Content</label><textarea className="form-textarea code" style={{ minHeight: '200px' }} value={configForm.content} onChange={e => setConfigForm({ ...configForm, content: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setConfigModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveConfig} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}