import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus, RiskLevel } from '../types';
import { WAVE_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const navigate = useNavigate();
  const loadWaves = async (params: WaveListParams = {}) => {
    setLoading(true);
    try {
      const data = await list_waves(params);
      setWaves(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setWaves(waves.filter(w => w.id !== wave.id));
      setToast('Wave deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getRiskPill = (risk: RiskLevel) => {
    const colors: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${colors[risk]}`}>{risk}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'module_name', header: 'Module' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'risk_level', header: 'Risk', render: (v) => getRiskPill(v as RiskLevel) },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div className="coverage-cell">
        <div className="coverage-bar"><div className={`coverage-fill ${Number(v) >= 80 ? 'progress-green' : Number(v) >= 50 ? 'progress-yellow' : 'progress-red'}`} style={{ width: `${v}%` }} /></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'rollout_percent', header: 'Rollout', render: (v) => `${v}%` },
    { key: 'total_components', header: 'Components' },
    { key: 'duration_weeks', header: 'Duration', render: (v) => `${v} weeks` },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as WaveStatus || undefined })}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Risk Level</label>
          <select className="filter-select" value={filters.risk_level || ''} onChange={e => setFilters({ ...filters, risk_level: e.target.value as RiskLevel || undefined })}>
            <option value="">All Risks</option>
            {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading waves...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : (
          <DataTable<WaveResponse>
            data={waves}
            columns={columns}
            keyField="id"
            onView={(wave) => navigate(`/waves/${wave.id}`)}
            onEdit={setEditWave}
            onDelete={handleDelete}
          />
        )}
      </div>
      {showCreateModal && <CreateWaveModal onClose={() => setShowCreateModal(false)} onCreated={(w) => { setWaves([...waves, w]); setToast('Wave created'); setShowCreateModal(false); }} />}
      {editWave && <EditWaveModal wave={editWave} onClose={() => setEditWave(null)} onUpdated={(w) => { setWaves(waves.map(x => x.id === w.id ? w : x)); setToast('Wave updated'); setEditWave(null); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function CreateWaveModal({ onClose, onCreated }: { onClose: () => void; onCreated: (w: WaveResponse) => void }) {
  const [form, setForm] = useState<WaveCreate>({ name: '', module_name: '', total_components: 1, duration_weeks: 1, risk_level: 'low' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_wave(form);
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
          <h2 className="modal-title">Create Wave</h2>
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
              <label className="form-label">Module Name <span>*</span></label>
              <input className="form-input" required value={form.module_name} onChange={e => setForm({ ...form, module_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Total Components <span>*</span></label>
                <input className="form-input" type="number" min={1} required value={form.total_components} onChange={e => setForm({ ...form, total_components: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (weeks) <span>*</span></label>
                <input className="form-input" type="number" min={1} required value={form.duration_weeks} onChange={e => setForm({ ...form, duration_weeks: Number(e.target.value) })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Risk Level <span>*</span></label>
                <select className="form-select" required value={form.risk_level} onChange={e => setForm({ ...form, risk_level: e.target.value as RiskLevel })}>
                  {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Feature Flag Name</label>
              <input className="form-input" value={form.feature_flag_name || ''} onChange={e => setForm({ ...form, feature_flag_name: e.target.value })} />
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