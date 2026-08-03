import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_wave, update_wave, list_components, create_component, update_component, delete_component } from '../api-client';
import type { WaveResponse, WaveUpdate, ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, Complexity, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditWave, setShowEditWave] = useState(false);
  const [showCreateComponent, setShowCreateComponent] = useState(false);
  const [editComponent, setEditComponent] = useState<ComponentResponse | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [waveData, componentsData] = await Promise.all([get_wave(id), list_components({ wave_id: id, page_size: 100 })]);
        setWave(waveData);
        setComponents(componentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleDeleteComponent = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete component "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setComponents(components.filter(c => c.id !== comp.id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow', not_started: 'pill-gray', migrated: 'pill-purple', testing: 'pill-orange', verified: 'pill-green' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getRiskPill = (risk: string) => {
    const colors: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${colors[risk]}`}>{risk}</span>;
  };
  const getCoverageCell = (value: number | null) => {
    if (value === null) return '-';
    const color = value >= 80 ? 'progress-green' : value >= 50 ? 'progress-yellow' : 'progress-red';
    return (
      <div className="coverage-cell">
        <div className="coverage-bar"><div className={`coverage-fill ${color}`} style={{ width: `${value}%` }} /></div>
        <span>{value.toFixed(0)}%</span>
      </div>
    );
  };
  const componentColumns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className="pill pill-gray">{v as string}</span> },
    { key: 'unit_coverage', header: 'Unit', render: (v) => getCoverageCell(v as number | null) },
    { key: 'integration_coverage', header: 'Integration', render: (v) => getCoverageCell(v as number | null) },
    { key: 'e2e_coverage', header: 'E2E', render: (v) => getCoverageCell(v as number | null) },
  ];
  if (loading) return <div className="loading">Loading wave details...</div>;
  if (error || !wave) return <div className="empty-state"><p>Error: {error || 'Wave not found'}</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 12 }}>
            ← Back
          </button>
          <h1 className="detail-title">{wave.name}</h1>
          <div className="detail-meta">
            {getStatusPill(wave.status)}
            {getRiskPill(wave.risk_level)}
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditWave(true)}>Edit Wave</button>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <label>Module</label>
              <span>{wave.module_name}</span>
            </div>
            <div className="detail-item">
              <label>Progress</label>
              <span>{wave.progress_percent}%</span>
              <div className="progress-bar" style={{ marginTop: 4 }}>
                <div className={`progress-fill ${wave.progress_percent >= 80 ? 'progress-green' : wave.progress_percent >= 50 ? 'progress-yellow' : 'progress-red'}`} style={{ width: `${wave.progress_percent}%` }} />
              </div>
            </div>
            <div className="detail-item">
              <label>Rollout</label>
              <span>{wave.rollout_percent}%</span>
            </div>
            <div className="detail-item">
              <label>Components</label>
              <span>{wave.migrated_components} / {wave.total_components}</span>
            </div>
            <div className="detail-item">
              <label>Duration</label>
              <span>{wave.duration_weeks} weeks</span>
            </div>
            <div className="detail-item">
              <label>Start Date</label>
              <span>{wave.start_date || '-'}</span>
            </div>
            <div className="detail-item">
              <label>End Date</label>
              <span>{wave.end_date || '-'}</span>
            </div>
            <div className="detail-item">
              <label>Feature Flag</label>
              <span>{wave.feature_flag_name || '-'}</span>
            </div>
          </div>
          {wave.description && (
            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Description</label>
              <p>{wave.description}</p>
            </div>
          )}
        </div>
      </div>
      <div className="page-header">
        <h2 className="section-title">Components ({components.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreateComponent(true)}>+ Add Component</button>
      </div>
      <div className="card">
        <DataTable<ComponentResponse>
          data={components}
          columns={componentColumns}
          keyField="id"
          onEdit={setEditComponent}
          onDelete={handleDeleteComponent}
        />
      </div>
      {showEditWave && <EditWaveModal wave={wave} onClose={() => setShowEditWave(false)} onUpdated={(w) => { setWave(w); setToast('Wave updated'); setShowEditWave(false); }} />}
      {showCreateComponent && <CreateComponentModal waveId={wave.id} onClose={() => setShowCreateComponent(false)} onCreated={(c) => { setComponents([c, ...components]); setToast('Component created'); setShowCreateComponent(false); }} />}
      {editComponent && <EditComponentModal component={editComponent} onClose={() => setEditComponent(null)} onUpdated={(c) => { setComponents(components.map(x => x.id === c.id ? c : x)); setToast('Component updated'); setEditComponent(null); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function EditWaveModal({ wave, onClose, onUpdated }: { wave: WaveResponse; onClose: () => void; onUpdated: (w: WaveResponse) => void }) {
  const [form, setForm] = useState<WaveUpdate>({ name: wave.name, description: wave.description || '', status: wave.status, progress_percent: wave.progress_percent, rollout_percent: wave.rollout_percent, start_date: wave.start_date || '', end_date: wave.end_date || '', feature_flag_name: wave.feature_flag_name || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_wave(wave.id, form);
      onUpdated(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Wave</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.progress_percent ?? 0} onChange={e => setForm({ ...form, progress_percent: Number(e.target.value) })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Rollout %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.rollout_percent ?? 0} onChange={e => setForm({ ...form, rollout_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Feature Flag</label>
                <input className="form-input" value={form.feature_flag_name || ''} onChange={e => setForm({ ...form, feature_flag_name: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function CreateComponentModal({ waveId, onClose, onCreated }: { waveId: string; onClose: () => void; onCreated: (c: ComponentResponse) => void }) {
  const [form, setForm] = useState<ComponentCreate>({ name: '', wave_id: waveId, angular_path: '', complexity: 'simple', has_state_management: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_component(form);
      onCreated(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create Component</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Name <span>*</span></label>
              <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Angular Path <span>*</span></label>
              <input className="form-input" required value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || 'simple'} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">&nbsp;</label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.has_state_management || false} onChange={e => setForm({ ...form, has_state_management: e.target.checked })} />
                  Has State Management
                </label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditComponentModal({ component, onClose, onUpdated }: { component: ComponentResponse; onClose: () => void; onUpdated: (c: ComponentResponse) => void }) {
  const [form, setForm] = useState<ComponentUpdate>({ name: component.name, react_path: component.react_path || '', status: component.status, complexity: component.complexity, has_state_management: component.has_state_management, unit_coverage: component.unit_coverage ?? undefined, integration_coverage: component.integration_coverage ?? undefined, e2e_coverage: component.e2e_coverage ?? undefined, lighthouse_score: component.lighthouse_score ?? undefined, notes: component.notes || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_component(component.id, form);
      onUpdated(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Component</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={form.has_state_management || false} onChange={e => setForm({ ...form, has_state_management: e.target.checked })} />
                Has State Management
              </label>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Unit Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.unit_coverage ?? ''} onChange={e => setForm({ ...form, unit_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.integration_coverage ?? ''} onChange={e => setForm({ ...form, integration_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">E2E Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.e2e_coverage ?? ''} onChange={e => setForm({ ...form, e2e_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input className="form-input" type="number" min={0} max={100} value={form.lighthouse_score ?? ''} onChange={e => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}