import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

export default function WavesPage() {
  const navigate = useNavigate();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planned',
    target_component_count: undefined
  });
  const [saving, setSaving] = useState(false);

  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_waves(params);
      setWaves(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditingWave(null);
    setForm({ name: '', description: '', start_date: '', end_date: '', status: 'planned', target_component_count: undefined });
    setModalOpen(true);
  };

  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status,
      target_component_count: wave.target_component_count
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingWave) {
        const updated = await update_wave(editingWave.id, form as WaveUpdate);
        setWaves(prev => prev.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves(prev => [...prev, created]);
        setTotal(prev => prev + 1);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(prev => prev.filter(w => w.id !== id));
      setTotal(prev => prev - 1);
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<WaveResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, row) => (
        <span className="wave-link" onClick={() => navigate(`/components?wave_id=${row.id}`)}>
          {row.name}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span>
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'target_component_count', header: 'Target', render: (val) => String(val ?? '-') },
    { key: 'migrated_component_count', header: 'Migrated', render: (val) => String(val ?? 0) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as WaveStatus || undefined, page: 1 })}
          >
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : <DataTable data={waves} columns={columns} keyField="id" />}
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button
            className="pagination-btn"
            disabled={filters.page === 1}
            onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
          >Previous</button>
          <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button
            className="pagination-btn"
            disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))}
            onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
          >Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input className="form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">End Date</label>
                <input className="form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Component Count</label>
                <input className="form-input" type="number" min={1} value={form.target_component_count ?? ''} onChange={e => setForm({ ...form, target_component_count: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}