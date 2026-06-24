import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [formData, setFormData] = useState<WaveCreate>({ name: '', sequence_number: 1, start_date: '', end_date: '' });
  const [filters, setFilters] = useState<WaveListParams>({
    status: (searchParams.get('status') as WaveStatus) || undefined,
    search: searchParams.get('search') || '',
    sort_by: 'sequence_number',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadWaves = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const data = await get_waves(params);
      setWaves(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves(filters);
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
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(prev => { value ? prev.set('search', value) : prev.delete('search'); return prev; });
    }, 300);
    setDebounce(t);
  };
  const handleStatusChange = (value: string) => {
    const status = value as WaveStatus | '';
    setFilters(f => ({ ...f, status: status || undefined, page: 1 }));
    setSearchParams(prev => { status ? prev.set('status', status) : prev.delete('status'); return prev; });
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as WaveListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreateModal = () => {
    setFormData({ name: '', sequence_number: 1, start_date: '', end_date: '' });
    setEditingWave(null);
    setModalMode('create');
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setFormData({
      name: wave.name,
      sequence_number: wave.sequence_number,
      start_date: wave.start_date,
      end_date: wave.end_date,
      description: wave.description,
      entry_criteria: wave.entry_criteria,
      exit_criteria: wave.exit_criteria
    });
    setModalMode('edit');
  };
  const handleSubmit = async () => {
    try {
      if (modalMode === 'create') {
        const created = await create_wave(formData);
        setWaves(w => [...w, created]);
        setToast({ type: 'success', message: 'Wave created successfully' });
      } else if (modalMode === 'edit' && editingWave) {
        const updated = await update_wave(editingWave.id, { ...formData, status: editingWave.status } as WaveUpdate);
        setWaves(w => w.map(x => x.id === updated.id ? updated : x));
        setToast({ type: 'success', message: 'Wave updated successfully' });
      }
      setModalMode(null);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(w => w.filter(x => x.id !== id));
      setToast({ type: 'success', message: 'Wave deleted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<WaveStatus, string> = {
      planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'sequence_number', header: 'Sequence' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'start_date', header: 'Start Date', render: (_, row) => formatDate(row.start_date) },
    { key: 'end_date', header: 'End Date', render: (_, row) => formatDate(row.end_date) },
    { key: 'application_count', header: 'Apps' },
    {
      key: 'id', header: 'Actions', sortable: false,
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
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
        <input
          type="text"
          className="filter-input"
          placeholder="Search waves..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <DataTable
          data={waves}
          columns={columns}
          sortBy={filters.sort_by}
          order={filters.order}
          onSort={handleSort}
          loading={loading}
          emptyMessage="No waves found. Create your first migration wave to get started."
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {waves.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalMode && (
        <div className="modal-overlay" onClick={() => setModalMode(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'create' ? 'Create Wave' : 'Edit Wave'}</h2>
              <button className="icon-btn" onClick={() => setModalMode(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Sequence Number</label>
                <input type="number" className="form-input" value={formData.sequence_number} onChange={e => setFormData(f => ({ ...f, sequence_number: Number(e.target.value) }))} min={1} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input" value={formData.start_date} onChange={e => setFormData(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">End Date</label>
                <input type="date" className="form-input" value={formData.end_date} onChange={e => setFormData(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              {modalMode === 'edit' && editingWave && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editingWave.status} onChange={e => setEditingWave(w => w ? { ...w, status: e.target.value as WaveStatus } : null)}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Entry Criteria</label>
                <textarea className="form-textarea" value={formData.entry_criteria || ''} onChange={e => setFormData(f => ({ ...f, entry_criteria: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Exit Criteria</label>
                <textarea className="form-textarea" value={formData.exit_criteria || ''} onChange={e => setFormData(f => ({ ...f, exit_criteria: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalMode(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{modalMode === 'create' ? 'Create' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}