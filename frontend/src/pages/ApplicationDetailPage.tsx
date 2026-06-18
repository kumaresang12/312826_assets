import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, delete_application, list_migrations, create_migration, list_validations, create_validation } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MIGRATION_STRATEGY_OPTIONS, APPLICATION_STATUS_OPTIONS, TASK_TYPE_OPTIONS, VALIDATION_TYPE_OPTIONS } from '../types';
import type { Application, ApplicationUpdate, Migration, MigrationCreate, Validation, ValidationCreate } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [migrations, setMigrations] = useState<Migration[]>([]);
  const [validations, setValidations] = useState<Validation[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [migrationModalOpen, setMigrationModalOpen] = useState(false);
  const [validationModalOpen, setValidationModalOpen] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [migrationForm, setMigrationForm] = useState<MigrationCreate>({ application_id: id!, task_name: '', task_type: 'database', source_system: '', target_system: '', data_transferred_gb: 0 });
  const [validationForm, setValidationForm] = useState<ValidationCreate>({ application_id: id!, validation_name: '', validation_type: 'data_consistency' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, migrationsData, validationsData] = await Promise.all([
          get_application(id),
          list_migrations({ application_id: id }),
          list_validations({ application_id: id }),
        ]);
        setApp(appData);
        setMigrations(migrationsData.items);
        setValidations(validationsData.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!app) return;
    setForm({ name: app.name, description: app.description, tier: app.tier, migration_strategy: app.migration_strategy, status: app.status, wave: app.wave, data_size_gb: app.data_size_gb, target_service: app.target_service, owner: app.owner, notes: app.notes });
    setEditModalOpen(true);
  };
  const handleSaveApp = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setEditModalOpen(false);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDeleteApp = async () => {
    if (!id || !window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      navigate('/applications');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateMigration = async () => {
    setSaving(true);
    try {
      const created = await create_migration(migrationForm);
      setMigrations(m => [...m, created]);
      setMigrationModalOpen(false);
      setMigrationForm({ application_id: id!, task_name: '', task_type: 'database', source_system: '', target_system: '', data_transferred_gb: 0 });
      setToast('Migration created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleCreateValidation = async () => {
    setSaving(true);
    try {
      const created = await create_validation(validationForm);
      setValidations(v => [...v, created]);
      setValidationModalOpen(false);
      setValidationForm({ application_id: id!, validation_name: '', validation_type: 'data_consistency' });
      setToast('Validation created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', migrated: 'green', validated: 'purple', failed: 'red' };
  const migStatusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', completed: 'green', failed: 'red', rollback: 'orange' };
  const valResultColors: Record<string, string> = { pending: 'gray', pass: 'green', fail: 'red', warning: 'yellow' };
  const migrationColumns: Column<Migration>[] = [
    { key: 'task_name', header: 'Task Name' },
    { key: 'task_type', header: 'Type', render: v => <span className="pill pill-blue">{v as string}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${migStatusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: v => {
      const p = v as number;
      const cls = p <= 25 ? 'progress-red' : p <= 50 ? 'progress-orange' : p <= 75 ? 'progress-yellow' : 'progress-green';
      return <div className="progress-bar"><div className={`progress-fill ${cls}`} style={{ width: `${p}%` }} /></div>;
    }},
    { key: 'source_system', header: 'Source' },
    { key: 'target_system', header: 'Target' },
  ];
  const validationColumns: Column<Validation>[] = [
    { key: 'validation_name', header: 'Name' },
    { key: 'validation_type', header: 'Type', render: v => <span className="pill pill-purple">{(v as string).replace('_', ' ')}</span> },
    { key: 'result', header: 'Result', render: v => <span className={`pill pill-${valResultColors[v as string]}`}>{v as string}</span> },
    { key: 'checksum_match', header: 'Checksum', render: v => v === null ? '-' : v ? '✅' : '❌' },
    { key: 'executed_at', header: 'Executed', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="empty-state"><div className="empty-state-title">Application not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/applications')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{app.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDeleteApp}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Status</span><span className={`pill pill-${statusColors[app.status]}`}>{app.status.replace('_', ' ')}</span></div>
            <div className="detail-item"><span className="detail-label">Tier</span><span className={`tier-badge tier-${app.tier === 1 ? '1' : app.tier <= 3 ? '2' : '4'}`}>{app.tier}</span></div>
            <div className="detail-item"><span className="detail-label">Wave</span><span className="detail-value">{app.wave}</span></div>
            <div className="detail-item"><span className="detail-label">Strategy</span><span className="detail-value">{app.migration_strategy}</span></div>
            <div className="detail-item"><span className="detail-label">Data Size</span><span className="detail-value">{app.data_size_gb.toFixed(1)} GB</span></div>
            <div className="detail-item"><span className="detail-label">Target Service</span><span className="detail-value">{app.target_service}</span></div>
            <div className="detail-item"><span className="detail-label">Owner</span><span className="detail-value">{app.owner}</span></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(app.created_at).toLocaleDateString()}</span></div>
          </div>
          {app.description && <div className="detail-item"><span className="detail-label">Description</span><span className="detail-value">{app.description}</span></div>}
          {app.notes && <div className="detail-item" style={{ marginTop: '1rem' }}><span className="detail-label">Notes</span><span className="detail-value">{app.notes}</span></div>}
        </div>
      </div>
      <div className="section-header">
        <h2 className="section-title">Migrations ({migrations.length})</h2>
        <button className="btn btn-primary" onClick={() => setMigrationModalOpen(true)}>+ Add Migration</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <DataTable<Migration> data={migrations} columns={migrationColumns} />
      </div>
      <div className="section-header">
        <h2 className="section-title">Validations ({validations.length})</h2>
        <button className="btn btn-primary" onClick={() => setValidationModalOpen(true)}>+ Add Validation</button>
      </div>
      <div className="card">
        <DataTable<Validation> data={validations} columns={validationColumns} />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Application</span><button className="icon-btn" onClick={() => setEditModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label required">Tier</label><select className="form-select" value={form.tier} onChange={e => setForm(f => ({ ...f, tier: Number(e.target.value) }))}>{[1,2,3,4,5].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Wave</label><select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>{[1,2,3,4,5].map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label required">Strategy</label><select className="form-select" value={form.migration_strategy} onChange={e => setForm(f => ({ ...f, migration_strategy: e.target.value as ApplicationUpdate['migration_strategy'] }))}>{MIGRATION_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationUpdate['status'] }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Data Size (GB)</label><input type="number" className="form-input" value={form.data_size_gb || 0} onChange={e => setForm(f => ({ ...f, data_size_gb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Target Service</label><input className="form-input" value={form.target_service || ''} onChange={e => setForm(f => ({ ...f, target_service: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Owner</label><input className="form-input" value={form.owner || ''} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveApp} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {migrationModalOpen && (
        <div className="modal-overlay" onClick={() => setMigrationModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Migration</span><button className="icon-btn" onClick={() => setMigrationModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Task Name</label><input className="form-input" value={migrationForm.task_name} onChange={e => setMigrationForm(f => ({ ...f, task_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={migrationForm.task_type} onChange={e => setMigrationForm(f => ({ ...f, task_type: e.target.value as MigrationCreate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Source System</label><input className="form-input" value={migrationForm.source_system} onChange={e => setMigrationForm(f => ({ ...f, source_system: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Target System</label><input className="form-input" value={migrationForm.target_system} onChange={e => setMigrationForm(f => ({ ...f, target_system: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Data Transferred (GB)</label><input type="number" className="form-input" value={migrationForm.data_transferred_gb || 0} onChange={e => setMigrationForm(f => ({ ...f, data_transferred_gb: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setMigrationModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateMigration} disabled={saving || !migrationForm.task_name || !migrationForm.source_system || !migrationForm.target_system}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {validationModalOpen && (
        <div className="modal-overlay" onClick={() => setValidationModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Validation</span><button className="icon-btn" onClick={() => setValidationModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Validation Name</label><input className="form-input" value={validationForm.validation_name} onChange={e => setValidationForm(f => ({ ...f, validation_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Validation Type</label><select className="form-select" value={validationForm.validation_type} onChange={e => setValidationForm(f => ({ ...f, validation_type: e.target.value as ValidationCreate['validation_type'] }))}>{VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label">Source Row Count</label><input type="number" className="form-input" value={validationForm.source_row_count ?? ''} onChange={e => setValidationForm(f => ({ ...f, source_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
                <div className="form-group"><label className="form-label">Target Row Count</label><input type="number" className="form-input" value={validationForm.target_row_count ?? ''} onChange={e => setValidationForm(f => ({ ...f, target_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
              </div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={validationForm.checksum_match || false} onChange={e => setValidationForm(f => ({ ...f, checksum_match: e.target.checked }))} /><label className="form-label">Checksum Match</label></div>
              <div className="form-group"><label className="form-label">Execution Time (ms)</label><input type="number" className="form-input" value={validationForm.execution_time_ms ?? ''} onChange={e => setValidationForm(f => ({ ...f, execution_time_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Details</label><textarea className="form-textarea" value={validationForm.details || ''} onChange={e => setValidationForm(f => ({ ...f, details: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setValidationModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateValidation} disabled={saving || !validationForm.validation_name}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}