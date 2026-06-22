import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import { WAVE_STATUS_OPTIONS } from '../types';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<WaveCreate>({ wave_number: 1, name: '', start_date: '', end_date: '', status: 'not_started' });
  useEffect(() => {
    loadWaves();
  }, [statusFilter]);
  const loadWaves = async () => {
    setLoading(true);
    try {
      const data = await list_waves({ status: statusFilter || undefined });
      setWaves(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditingWave(null);
    setForm({ wave_number: waves.length + 1, name: '', start_date: '', end_date: '', status: 'not_started' });
    setShowModal(true);
  };
  const openEdit = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({ wave_number: wave.wave_number, name: wave.name, description: wave.description || '', start_date: wave.start_date, end_date: wave.end_date, status: wave.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWave) {
        const updateData: WaveUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, status: form.status };
        const updated = await update_wave(editingWave.id, updateData);
        setWaves(waves.map(w => w.id === updated.id ? updated : w));
        showToast('Wave updated successfully', 'success');
      } else {
        const created = await create_wave(form);
        setWaves([...waves, created]);
        showToast('Wave created successfully', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter(w => w.id !== id));
      showToast('Wave deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getWaveStatusColor(v as WaveStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'application_count', header: 'Apps' },
    { key: 'completed_count', header: 'Completed' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={waves}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No waves found. Create your first wave to get started."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Wave Number</label>
                  <input type="number" className="form-input" value={form.wave_number} onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })} min={1} max={10} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={100} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as WaveStatus })}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingWave ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function getWaveStatusColor(status: WaveStatus): string {
  switch (status) {
    case 'not_started': return 'gray';
    case 'in_progress': return 'blue';
    case 'completed': return 'green';
    case 'blocked': return 'red';
    default: return 'gray';
  }
}