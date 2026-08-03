import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus, WaveComplexity } from '../types';
import { WAVE_STATUS_OPTIONS, WAVE_COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    status: (searchParams.get('status') as WaveStatus) || undefined,
    complexity: undefined
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [createForm, setCreateForm] = useState<WaveCreate>({
    name: '', complexity: 'low', duration_months: 3, description: '', start_date: '', status: 'not_started'
  });
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadWaves();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadWaves = async () => {
    setLoading(true);
    try {
      const data = await list_waves(filters);
      setWaves(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_wave(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', complexity: 'low', duration_months: 3, description: '', start_date: '', status: 'not_started' });
      setToast('Wave created successfully');
      loadWaves();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingWave) return;
    setSubmitting(true);
    try {
      await update_wave(editingWave.id, editForm);
      setShowEditModal(false);
      setEditingWave(null);
      setToast('Wave updated successfully');
      loadWaves();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setToast('Wave deleted');
      loadWaves();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setEditForm({
      name: wave.name, description: wave.description, complexity: wave.complexity,
      duration_months: wave.duration_months, start_date: wave.start_date,
      status: wave.status, progress_percent: wave.progress_percent
    });
    setShowEditModal(true);
  };
  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<WaveStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red'
    };
    return colors[status];
  };
  const getComplexityPill = (complexity: WaveComplexity) => {
    const colors: Record<WaveComplexity, string> = {
      low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red'
    };
    return colors[complexity];
  };
  const getProgressClass = (percent: number) => {
    if (percent < 33) return 'low';
    if (percent < 66) return 'medium';
    return 'high';
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${getComplexityPill(v as WaveComplexity)}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as WaveStatus)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ minWidth: 100 }}>
        <div className="progress-bar"><div className={`progress-fill ${getProgressClass(v as number)}`} style={{ width: `${v}%` }}></div></div>
        <span style={{ fontSize: '0.75rem' }}>{v}%</span>
      </div>
    )},
    { key: 'duration_months', header: 'Duration', render: (v) => `${v} months` },
    { key: 'start_date', header: 'Start Date', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'application_count', header: 'Apps' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/waves/${row.id}`)}>View</button>
        <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading">Loading waves...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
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
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters({ ...filters, complexity: e.target.value as WaveComplexity || undefined })}>
            <option value="">All Complexity</option>
            {WAVE_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {waves.length === 0 ? (
          <div className="empty-state">
            <p>No waves found</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Create First Wave</button>
          </div>
        ) : (
          <DataTable data={waves} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Wave</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={createForm.complexity} onChange={e => setCreateForm({ ...createForm, complexity: e.target.value as WaveComplexity })}>
                  {WAVE_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Duration (months)</label>
                <input type="number" className="form-input" min={1} max={12} value={createForm.duration_months} onChange={e => setCreateForm({ ...createForm, duration_months: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={createForm.start_date || ''} onChange={e => setCreateForm({ ...createForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={createForm.status || 'not_started'} onChange={e => setCreateForm({ ...createForm, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingWave && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm({ ...editForm, complexity: e.target.value as WaveComplexity })}>
                  {WAVE_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (months)</label>
                <input type="number" className="form-input" min={1} max={12} value={editForm.duration_months || ''} onChange={e => setEditForm({ ...editForm, duration_months: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent ?? ''} onChange={e => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}