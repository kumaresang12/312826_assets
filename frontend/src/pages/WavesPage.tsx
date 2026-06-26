import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
const statusPillClass = (status: WaveStatus): string => {
  const map: Record<WaveStatus, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return map[status] || 'pill-gray';
};
export default function WavesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    status: (searchParams.get('status') as WaveStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    description: '',
    start_date: '',
    target_end_date: '',
    status: 'planned',
  });
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_waves(params);
      setWaves(res.items);
      setTotal(res.total);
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
  const handleFilterChange = (key: keyof WaveListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    if (value) {
      setSearchParams({ [key]: value });
    } else {
      setSearchParams({});
    }
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', description: '', start_date: '', target_end_date: '', status: 'planned' });
    setModalOpen(true);
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditItem(wave);
    setForm({
      name: wave.name,
      description: wave.description,
      start_date: wave.start_date,
      target_end_date: wave.target_end_date,
      status: wave.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: WaveUpdate = { ...form };
        const updated = await update_wave(editItem.id, updateData);
        setWaves(waves.map((w) => (w.id === updated.id ? updated : w)));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves([...waves, created]);
        setTotal(total + 1);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter((w) => w.id !== id));
      setTotal(total - 1);
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass(val as WaveStatus)}`}>{String(val).replace('_', ' ')}</span>,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (val) => (
        <div className="progress-wrapper">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${val}%` }}></div>
          </div>
          <span className="progress-text">{val}%</span>
        </div>
      ),
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'target_end_date', header: 'Target End' },
    { key: 'component_count', header: 'Components' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={waves}
          columns={columns}
          loading={loading}
          emptyMessage="No waves found"
          emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>Create your first wave</button>}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {waves.length} of {total}</span>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target End Date</label>
                <input type="date" className="form-input" value={form.target_end_date} onChange={(e) => setForm({ ...form, target_end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}