import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPillClass(status: WaveStatus): string {
  switch (status) {
    case 'planned': return 'pill pill-gray';
    case 'active': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
}

export default function WavesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<WaveListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as WaveStatus) || undefined,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', start_date: '', end_date: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves({ ...params, page, page_size: 20 });
      setWaves(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof WaveListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    const sp = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) sp.set(k, String(v)); });
    setSearchParams(sp);
  };

  const openCreate = () => {
    setEditWave(null);
    setForm({ name: '', start_date: '', end_date: '' });
    setModalOpen(true);
  };

  const openEdit = (wave: WaveResponse) => {
    setEditWave(wave);
    setForm({
      name: wave.name,
      description: wave.description,
      start_date: wave.start_date,
      end_date: wave.end_date,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editWave) {
        const updateData: WaveUpdate = { ...form };
        await update_wave(editWave.id, updateData);
        showToast('Wave updated', 'success');
      } else {
        await create_wave(form);
        showToast('Wave created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this wave?')) return;
    try {
      await delete_wave(id);
      showToast('Wave deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (wave: WaveResponse, newStatus: WaveStatus) => {
    setStatusDropdown(null);
    try {
      await update_wave(wave.id, { status: newStatus });
      setWaves((prev) => prev.map((w) => (w.id === wave.id ? { ...w, status: newStatus } : w)));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span className="text-truncate">{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div style={{ position: 'relative' }}>
          <span className={getStatusPillClass(v as WaveStatus)} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {WAVE_STATUS_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'start_date', header: 'Start Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'end_date', header: 'End Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'module_count', header: 'Modules', render: (v) => String(v) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search waves..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<WaveResponse> data={waves} columns={columns} loading={loading} emptyMessage="No waves found." onRowClick={(row) => openEdit(row)} />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {waves.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editWave ? 'Edit Wave' : 'Add Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}