import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { APPLICATION_STATUS_OPTIONS, MIGRATION_STATUS_OPTIONS, MIGRATION_PATTERN_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationUpdate, ComponentResponse, ComponentCreate, ComponentUpdate, ApplicationStatus, MigrationStatus, MigrationPattern, Complexity } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showComponentModal, setShowComponentModal] = useState(false);
  const [editComponent, setEditComponent] = useState<ComponentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, compData] = await Promise.all([get_application(id), list_components({ application_id: id, page_size: 100 })]);
      setApp(appData);
      setComponents(compData.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleDeleteComponent = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete "${comp.name}"?`)) return;
    try { await delete_component(comp.id); setComponents(c => c.filter(x => x.id !== comp.id)); setToast('Component deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const getStatusClass = (s: MigrationStatus) => {
    const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
    return map[s];
  };
  const getComplexityClass = (c: Complexity) => {
    const map: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return map[c];
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'migration_pattern', header: 'Pattern', render: v => <span className="pill pill-purple">{String(v).replace('_', ' ')}</span> },
    { key: 'migration_status', header: 'Status', render: v => <span className={`pill ${getStatusClass(v as MigrationStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: v => <span className={`pill ${getComplexityClass(v as Complexity)}`}>{String(v)}</span> },
    { key: 'latest_coverage_percent', header: 'Coverage', render: v => v !== null ? <span className={Number(v) >= 85 ? 'coverage-good' : 'coverage-bad'}>{Number(v).toFixed(1)}%</span> : '-' },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p><button className="btn btn-primary" onClick={() => navigate('/applications')}>Back</button></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/applications')}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-label">Tier</div><div className="detail-value"><span className={`tier-badge tier-${app.tier}`}>{app.tier}</span></div></div>
        <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${app.status === 'completed' ? 'pill-green' : app.status === 'blocked' ? 'pill-red' : app.status === 'in_progress' ? 'pill-blue' : 'pill-gray'}`}>{app.status.replace('_', ' ')}</span></div></div>
        <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{app.progress_percent}%</div></div>
        <div className="detail-item"><div className="detail-label">Components</div><div className="detail-value">{app.component_count}</div></div>
        <div className="detail-item"><div className="detail-label">Target Bundle Size</div><div className="detail-value">{app.target_bundle_size_kb} KB</div></div>
        <div className="detail-item"><div className="detail-label">Target TTI</div><div className="detail-value">{app.target_tti_ms} ms</div></div>
        {app.repository_url && <div className="detail-item"><div className="detail-label">Repository</div><div className="detail-value"><a href={app.repository_url} target="_blank" rel="noopener noreferrer" className="link">{app.repository_url}</a></div></div>}
        {app.description && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{app.description}</div></div>}
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Components</span>
          <button className="btn btn-primary btn-sm" onClick={() => { setEditComponent(null); setShowComponentModal(true); }}>+ Add Component</button>
        </div>
        <DataTable data={components} columns={columns} keyField="id" onEdit={row => { setEditComponent(row); setShowComponentModal(true); }} onDelete={handleDeleteComponent} emptyMessage="No components yet." />
      </div>
      {showEditModal && <EditApplicationModal app={app} onClose={() => setShowEditModal(false)} onSaved={updated => { setApp(updated); setShowEditModal(false); setToast('Application updated'); }} />}
      {showComponentModal && <ComponentModal item={editComponent} applicationId={app.id} onClose={() => setShowComponentModal(false)} onSaved={comp => { if (editComponent) setComponents(c => c.map(x => x.id === comp.id ? comp : x)); else setComponents(c => [comp, ...c]); setShowComponentModal(false); setToast(editComponent ? 'Component updated' : 'Component created'); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function EditApplicationModal({ app, onClose, onSaved }: { app: ApplicationResponse; onClose: () => void; onSaved: (a: ApplicationResponse) => void }) {
  const [form, setForm] = useState<ApplicationUpdate>({ name: app.name, description: app.description || '', status: app.status, repository_url: app.repository_url || '', progress_percent: app.progress_percent, target_bundle_size_kb: app.target_bundle_size_kb, target_tti_ms: app.target_tti_ms });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setSaving(true); try { const result = await update_application(app.id, form); onSaved(result); } catch (e) { setError((e as Error).message); setSaving(false); } };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Progress %</label><input className="form-input" type="number" min="0" max="100" required value={form.progress_percent ?? 0} onChange={e => setForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
            <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={form.repository_url || ''} onChange={e => setForm(f => ({ ...f, repository_url: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Target Bundle Size (KB)</label><input className="form-input" type="number" value={form.target_bundle_size_kb ?? 250} onChange={e => setForm(f => ({ ...f, target_bundle_size_kb: Number(e.target.value) }))} /></div>
            <div className="form-group"><label className="form-label">Target TTI (ms)</label><input className="form-input" type="number" value={form.target_tti_ms ?? 1800} onChange={e => setForm(f => ({ ...f, target_tti_ms: Number(e.target.value) }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </form>
      </div>
    </div>
  );
}
function ComponentModal({ item, applicationId, onClose, onSaved }: { item: ComponentResponse | null; applicationId: string; onClose: () => void; onSaved: (c: ComponentResponse) => void }) {
  const isEdit = !!item;
  const [form, setForm] = useState<ComponentCreate & ComponentUpdate>(item ? { application_id: item.application_id, name: item.name, angular_path: item.angular_path || '', vue_path: item.vue_path || '', migration_pattern: item.migration_pattern, migration_status: item.migration_status, complexity: item.complexity, notes: item.notes || '' } : { application_id: applicationId, name: '', angular_path: '', vue_path: '', migration_pattern: 'direct_port', complexity: 'medium', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setSaving(true); try { const result = isEdit ? await update_component(item!.id, form) : await create_component(form as ComponentCreate); onSaved(result); } catch (e) { setError((e as Error).message); setSaving(false); } };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">{isEdit ? 'Edit Component' : 'New Component'}</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Angular Path</label><input className="form-input" value={form.angular_path || ''} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Vue Path</label><input className="form-input" value={form.vue_path || ''} onChange={e => setForm(f => ({ ...f, vue_path: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label required">Migration Pattern</label><select className="form-select" required value={form.migration_pattern} onChange={e => setForm(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern }))}>{MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}</select></div>
            {isEdit && <div className="form-group"><label className="form-label required">Migration Status</label><select className="form-select" required value={form.migration_status} onChange={e => setForm(f => ({ ...f, migration_status: e.target.value as MigrationStatus }))}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>}
            <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </form>
      </div>
    </div>
  );
}