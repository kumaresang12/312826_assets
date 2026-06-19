import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { Wave, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<WaveStatus, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
export default function WavesPage() {
  const navigate = useNavigate();
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({ status: undefined, sort_by: 'wave_number', order: 'asc' });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingWave, setEditingWave] = useState<Wave | null>(null);
  const [createForm, setCreateForm] = useState<WaveCreate>({ wave_number: 1, name: '', description: '', start_date: '', end_date: '' });
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_waves(filters); setWaves(res.items); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_wave(createForm);
      setShowCreateModal(false);
      setCreateForm({ wave_number: 1, name: '', description: '', start_date: '', end_date: '' });
      setToast('Wave created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingWave) return;
    try {
      await update_wave(editingWave.id, editForm);
      setEditingWave(null);
      setToast('Wave updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this wave?')) return;
    try { await delete_wave(id); setToast('Wave deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<Wave>[] = [
    { key: 'wave_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as WaveStatus]}`}>{v}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'total_applications', header: 'Apps' },
    { key: 'completed_applications', header: 'Completed' },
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
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as WaveStatus || undefined }))}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <DataTable data={waves} columns={columns} onRowClick={wave => navigate(`/applications?wave_id=${wave.id}`)} actions={wave => (
          <div className="actions">
            <button className="icon-btn" onClick={() => { setEditingWave(wave); setEditForm({ name: wave.name, description: wave.description, status: wave.status, start_date: wave.start_date, end_date: wave.end_date }); }}>✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(wave.id)}>🗑️</button>
          </div>
        )} />
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Wave</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Wave Number</label><input className="form-input" type="number" min="1" value={createForm.wave_number} onChange={e => setCreateForm(f => ({ ...f, wave_number: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input className="form-input" type="date" value={createForm.start_date} onChange={e => setCreateForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">End Date</label><input className="form-input" type="date" value={createForm.end_date} onChange={e => setCreateForm(f => ({ ...f, end_date: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingWave && (
        <div className="modal-overlay" onClick={() => setEditingWave(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Wave</h2><button className="modal-close" onClick={() => setEditingWave(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as WaveStatus }))}>{WAVE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Start Date</label><input className="form-input" type="date" value={editForm.start_date || ''} onChange={e => setEditForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input className="form-input" type="date" value={editForm.end_date || ''} onChange={e => setEditForm(f => ({ ...f, end_date: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingWave(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}