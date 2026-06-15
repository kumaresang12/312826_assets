import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreateRequest, WaveUpdateRequest } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = {
  planned: 'badge-gray', in_progress: 'badge-blue', completed: 'badge-green', blocked: 'badge-red'
};

function WavesPage() {
  const [data, setData] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreateRequest>({ name: '', wave_number: 1, start_date: '', end_date: '', target_migration_percent: 0 });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await get_waves({ status: statusFilter || undefined });
      setData(res);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_wave(editItem.id, form as WaveUpdateRequest);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Wave updated');
      } else {
        const created = await create_wave(form);
        setData([...data, created]);
        setToast('Wave created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', wave_number: 1, start_date: '', end_date: '', target_migration_percent: 0 });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: WaveResponse) => {
    if (!window.confirm(`Delete wave "${item.name}"?`)) return;
    try {
      await delete_wave(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Wave deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: WaveResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, wave_number: item.wave_number, start_date: item.start_date, end_date: item.end_date, target_migration_percent: item.target_migration_percent, objectives: item.objectives });
    setModalOpen(true);
  };

  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_number', header: 'Wave #' },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${statusColors[v as string] || 'badge-gray'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'target_migration_percent', header: 'Target %', render: (v) => `${v}%` },
    { key: 'actual_migration_percent', header: 'Actual %', render: (v) => <><div className="progress-bar" style={{ width: 80 }}><div className="progress-bar-fill green" style={{ width: `${v}%` }} /></div><span style={{ marginLeft: 8 }}>{v}%</span></> },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-error)' }}>Error: {error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Migration Waves</h1><p className="page-subtitle">Plan and track migration phases</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', wave_number: 1, start_date: '', end_date: '', target_migration_percent: 0 }); setModalOpen(true); }}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={data}
        columns={columns}
        actions={(row) => (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
            <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
          </>
        )}
      />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Wave' : 'Create Wave'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Wave Number<span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.wave_number} onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target %<span className="required">*</span></label>
                  <input type="number" className="form-input" min={0} max={100} value={form.target_migration_percent} onChange={e => setForm({ ...form, target_migration_percent: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date<span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date<span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default WavesPage;