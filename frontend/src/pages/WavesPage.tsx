import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus, WaveListParams } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({ sort_by: 'wave_number', order: 'asc' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '', wave_number: 1, description: '', start_date: '', end_date: '', status: 'not_started'
  });
  const [submitting, setSubmitting] = useState(false);
  const loadWaves = async (params: WaveListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_waves(params);
      setWaves(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadWaves(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditWave(null);
    setForm({ name: '', wave_number: 1, description: '', start_date: '', end_date: '', status: 'not_started' });
    setModalOpen(true);
  };
  const openEdit = (wave: WaveResponse) => {
    setEditWave(wave);
    setForm({
      name: wave.name, wave_number: wave.wave_number, description: wave.description || '',
      start_date: wave.start_date, end_date: wave.end_date, status: wave.status
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editWave) {
        const updateData: WaveUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, status: form.status };
        await update_wave(editWave.id, updateData);
        setToast('Wave updated successfully');
      } else {
        await create_wave(form);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
      loadWaves(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setToast('Wave deleted successfully');
      loadWaves(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSort = (key: keyof WaveResponse) => {
    const sortableKeys = ['wave_number', 'start_date', 'end_date', 'status'];
    if (!sortableKeys.includes(String(key))) return;
    setFilters(f => ({
      ...f,
      sort_by: String(key),
      order: f.sort_by === String(key) && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const getStatusPill = (status: WaveStatus) => {
    const classes: Record<WaveStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red'
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #', sortable: true },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', sortable: true, render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'start_date', header: 'Start Date', sortable: true },
    { key: 'end_date', header: 'End Date', sortable: true },
    { key: 'component_count', header: 'Components' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  const isFormValid = form.name && form.wave_number && form.start_date && form.end_date;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value || undefined }))}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <DataTable
          data={waves}
          columns={columns}
          onSort={handleSort}
          sortKey={filters.sort_by as keyof WaveResponse}
          sortOrder={filters.order as 'asc' | 'desc'}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave Number <span className="required">*</span></label>
                <input className="form-input" type="number" min={1} max={10} value={form.wave_number} onChange={e => setForm(f => ({ ...f, wave_number: Number(e.target.value) }))} disabled={!!editWave} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} maxLength={500} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as WaveStatus }))}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!isFormValid || submitting}>
                {submitting ? 'Saving...' : editWave ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}