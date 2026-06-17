import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
function getStatusPill(status: string) {
  const styles: Record<string, string> = {
    planned: 'pill pill-gray',
    in_progress: 'pill pill-blue',
    completed: 'pill pill-green',
    cancelled: 'pill pill-red'
  };
  return <span className={styles[status] || 'pill pill-gray'}>{status.replace('_', ' ')}</span>;
}
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<WaveListParams>({
    search: '',
    status: undefined,
    page: 1,
    page_size: 20,
    sort_by: 'sequence_number',
    order: 'asc'
  });
  const [showModal, setShowModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    description: '',
    sequence_number: 1,
    start_date: null,
    end_date: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves(params);
      setWaves(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof WaveListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingWave(null);
    setForm({
      name: '',
      description: '',
      sequence_number: waves.length + 1,
      start_date: null,
      end_date: null
    });
    setShowModal(true);
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      name: wave.name,
      description: wave.description || '',
      sequence_number: wave.sequence_number,
      start_date: wave.start_date,
      end_date: wave.end_date
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingWave) {
        const updateData: WaveUpdate = { ...form };
        const updated = await update_wave(editingWave.id, updateData);
        setWaves(ws => ws.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated');
      } else {
        const created = await create_wave(form);
        setWaves(ws => [...ws, created]);
        setTotal(t => t + 1);
        setToast('Wave created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setWaves(ws => ws.filter(w => w.id !== wave.id));
      setTotal(t => t - 1);
      setToast('Wave deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'sequence_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'start_date', header: 'Start Date', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'end_date', header: 'End Date', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'application_count', header: 'Apps' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable<WaveResponse>
          data={waves}
          columns={columns}
          loading={loading}
          onEdit={openEditModal}
          onDelete={handleDelete}
          emptyMessage="No waves found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">
              Showing {waves.length} of {total} waves
            </span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Previous
              </button>
              <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Sequence Number</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={form.sequence_number}
                  onChange={e => setForm(f => ({ ...f, sequence_number: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.start_date || ''}
                  onChange={e => setForm(f => ({ ...f, start_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.end_date || ''}
                  onChange={e => setForm(f => ({ ...f, end_date: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name || form.sequence_number < 1}>
                {editingWave ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}