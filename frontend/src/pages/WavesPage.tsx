import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreateRequest, WaveUpdateRequest, WaveStatus, Module } from '../types';
import { WAVE_STATUS_OPTIONS, MODULE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreateRequest>({ wave_number: 1, name: '', module_name: 'settings', planned_start_date: '', planned_end_date: '', target_component_count: 1, target_test_pass_rate: 90 });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_waves({ status: statusFilter || undefined });
      setWaves(data.items || []);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [statusFilter]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_wave(form);
      setWaves([...waves, created]);
      setShowModal(false);
      setForm({ wave_number: 1, name: '', module_name: 'settings', planned_start_date: '', planned_end_date: '', target_component_count: 1, target_test_pass_rate: 90 });
      setToast('Wave created successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingWave) return;
    try {
      const updateData: WaveUpdateRequest = { name: form.name, description: form.description, status: editingWave.status };
      const updated = await update_wave(editingWave.id, updateData);
      setWaves(waves.map(w => w.id === updated.id ? updated : w));
      setEditingWave(null);
      setShowModal(false);
      setToast('Wave updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter(w => w.id !== id));
      setToast('Wave deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (wave: WaveResponse, newStatus: WaveStatus) => {
    try {
      const updated = await update_wave(wave.id, { status: newStatus });
      setWaves(waves.map(w => w.id === updated.id ? updated : w));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({ wave_number: wave.wave_number, name: wave.name, module_name: wave.module_name, description: wave.description, planned_start_date: wave.planned_start_date, planned_end_date: wave.planned_end_date, target_component_count: wave.target_component_count, target_test_pass_rate: wave.target_test_pass_rate });
    setShowModal(true);
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #', render: v => <span style={{ fontWeight: 600 }}>Wave {String(v)}</span> },
    { key: 'name', header: 'Name' },
    { key: 'module_name', header: 'Module', render: v => <span className="pill blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <StatusDropdown value={v as WaveStatus} onChange={s => handleStatusChange(row, s)} options={WAVE_STATUS_OPTIONS as unknown as WaveStatus[]} />
    )},
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="progress-bar" style={{ width: 80 }}><div className={`progress-fill ${Number(v) >= 80 ? 'green' : Number(v) >= 50 ? 'yellow' : 'red'}`} style={{ width: `${v}%` }} /></div>
        <span>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'target_test_pass_rate', header: 'Test Target', render: v => `${v}%` },
    { key: 'planned_start_date', header: 'Start Date' },
    { key: 'planned_end_date', header: 'End Date' },
  ];
  if (error) return <div className="empty-state"><div className="empty-title">Error</div><p>{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Migration Waves</h1><p className="page-subtitle">Track progress across all 6 migration waves</p></div>
        <button className="btn btn-primary" onClick={() => { setEditingWave(null); setForm({ wave_number: 1, name: '', module_name: 'settings', planned_start_date: '', planned_end_date: '', target_component_count: 1, target_test_pass_rate: 90 }); setShowModal(true); }}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={waves} columns={columns} loading={loading} emptyMessage="No waves found." actions={row => (
        <>
          <button className="action-btn edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Wave Number</label>
                  <input type="number" className="form-input" min={1} max={6} value={form.wave_number} onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Module</label>
                  <select className="form-input" value={form.module_name} onChange={e => setForm({ ...form, module_name: e.target.value as Module })}>
                    {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.planned_start_date} onChange={e => setForm({ ...form, planned_start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.planned_end_date} onChange={e => setForm({ ...form, planned_end_date: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Target Components</label>
                  <input type="number" className="form-input" min={1} value={form.target_component_count} onChange={e => setForm({ ...form, target_component_count: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Test Pass Rate Target (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.target_test_pass_rate} onChange={e => setForm({ ...form, target_test_pass_rate: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingWave ? handleUpdate : handleCreate}>{editingWave ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}

function StatusDropdown({ value, onChange, options }: { value: WaveStatus; onChange: (s: WaveStatus) => void; options: WaveStatus[] }) {
  const [open, setOpen] = useState(false);
  const colors: Record<string, string> = { not_started: 'gray', in_progress: 'blue', completed: 'green', blocked: 'red' };
  return (
    <div className="inline-status">
      <span className={`pill ${colors[value] || 'gray'}`} style={{ cursor: 'pointer' }} onClick={() => setOpen(!open)}>{value.replace('_', ' ')}</span>
      {open && (
        <div className="status-dropdown">
          {options.map(s => <div key={s} className="status-option" onClick={() => { onChange(s); setOpen(false); }}>{s.replace('_', ' ')}</div>)}
        </div>
      )}
    </div>
  );
}