import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Wave, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

export default function WavesPage() {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingWave, setEditingWave] = useState<Wave | null>(null);
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState<WaveCreate>({
    wave_number: 1,
    name: '',
    start_date: new Date().toISOString().split('T')[0],
    status: 'planned'
  });
  const [editForm, setEditForm] = useState<WaveUpdate>({});

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_waves();
      setWaves(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_wave(createForm);
      setShowCreateModal(false);
      setCreateForm({ wave_number: 1, name: '', start_date: new Date().toISOString().split('T')[0], status: 'planned' });
      setToast('Wave created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editingWave) return;
    setSaving(true);
    try {
      await update_wave(editingWave.id, editForm);
      setEditingWave(null);
      setEditForm({});
      setToast('Wave updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (wave: Wave) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setToast('Wave deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (wave: Wave) => {
    setEditingWave(wave);
    setEditForm({
      name: wave.name,
      description: wave.description || '',
      status: wave.status,
      start_date: wave.start_date,
      target_end_date: wave.target_end_date || '',
      actual_end_date: wave.actual_end_date || ''
    });
  };

  const columns: Column<Wave>[] = [
    { key: 'wave_number', header: 'Wave #', render: (v) => `Wave ${v}` },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'target_end_date', header: 'Target End', render: (v) => String(v || '-') },
    { key: 'component_count', header: 'Components', render: (v) => String(v) },
    { key: 'migrated_count', header: 'Migrated', render: (v) => String(v) }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Wave</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><span className="spinner"></span>Loading waves...</div>
      ) : (
        <DataTable
          data={waves}
          columns={columns}
          actions={(wave) => (
            <>
              <button className="btn btn-icon" onClick={() => openEditModal(wave)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(wave)} title="Delete">🗑️</button>
            </>
          )}
        />
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Wave</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Wave Number <span className="required">*</span></label>
                <select className="form-select" value={createForm.wave_number} onChange={e => setCreateForm({...createForm, wave_number: Number(e.target.value)})}>
                  {[1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({...createForm, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.start_date} onChange={e => setCreateForm({...createForm, start_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Target End Date</label>
                <input type="date" className="form-input" value={createForm.target_end_date || ''} onChange={e => setCreateForm({...createForm, target_end_date: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name || !createForm.start_date}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingWave && (
        <div className="modal-overlay" onClick={() => setEditingWave(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="modal-close" onClick={() => setEditingWave(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as WaveStatus})}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm({...editForm, start_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Target End Date</label>
                <input type="date" className="form-input" value={editForm.target_end_date || ''} onChange={e => setEditForm({...editForm, target_end_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual End Date</label>
                <input type="date" className="form-input" value={editForm.actual_end_date || ''} onChange={e => setEditForm({...editForm, actual_end_date: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingWave(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}