import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave, get_wave, list_components } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, ComponentResponse, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: WaveStatus): string {
  switch (status) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function WavesPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({ status: searchParams.get('status') as WaveStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', start_date: '', end_date: '', status: 'planned' });
  const [detailWave, setDetailWave] = useState<WaveResponse | null>(null);
  const [detailComponents, setDetailComponents] = useState<ComponentResponse[]>([]);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const loadWaves = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const data = await list_waves({ ...params, page, page_size: 20 });
      setWaves(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (waveId: string) => {
    try {
      const [wave, comps] = await Promise.all([
        get_wave(waveId),
        list_components({ wave_id: waveId, page_size: 100 }),
      ]);
      setDetailWave(wave);
      setDetailComponents(comps.items);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      loadWaves(filters);
    }
  }, [id, filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value as WaveStatus || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditingWave(null);
    setForm({ name: '', start_date: '', end_date: '', status: 'planned' });
    setShowModal(true);
  };
  const openEdit = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWave) {
        const updated = await update_wave(editingWave.id, form as WaveUpdate);
        setWaves((w) => w.map((x) => (x.id === updated.id ? updated : x)));
        if (detailWave?.id === updated.id) setDetailWave(updated);
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves((w) => [...w, created]);
        setToast('Wave created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setWaves((w) => w.filter((x) => x.id !== wave.id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (wave: WaveResponse, status: WaveStatus) => {
    try {
      const updated = await update_wave(wave.id, { status });
      setWaves((w) => w.map((x) => (x.id === updated.id ? updated : x)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (id && detailWave) {
    return (
      <div>
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{detailWave.name}</h1>
            <div className="detail-meta">
              <span className={getStatusPillClass(detailWave.status)}>{detailWave.status}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/waves')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailWave)}>Edit Wave</button>
          </div>
        </div>
        <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div className="detail-grid">
            <div className="detail-item"><label>Description</label><span>{detailWave.description || '—'}</span></div>
            <div className="detail-item"><label>Start Date</label><span>{detailWave.start_date}</span></div>
            <div className="detail-item"><label>End Date</label><span>{detailWave.end_date}</span></div>
            <div className="detail-item"><label>Components</label><span>{detailWave.component_count}</span></div>
            <div className="detail-item"><label>Completed</label><span>{detailWave.completed_count}</span></div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 className="section-title">Assigned Components</h2>
          {detailComponents.length === 0 ? (
            <div className="empty-state"><p>No components assigned to this wave.</p></div>
          ) : (
            <DataTable
              data={detailComponents}
              columns={[
                { key: 'name', header: 'Name' },
                { key: 'complexity', header: 'Complexity' },
                { key: 'status', header: 'Status' },
                { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
              ]}
              onRowClick={(row) => navigate(`/components/${row.id}`)}
            />
          )}
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Wave</h2>
                <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input className="form-input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input className="form-input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                    {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={getStatusPillClass(row.status)}
          style={{ cursor: 'pointer' }}
          value={row.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleStatusChange(row, e.target.value as WaveStatus)}
        >
          {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ),
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'component_count', header: 'Components' },
    { key: 'completed_count', header: 'Completed' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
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
      <div className="filters">
        <input
          className="filter-input"
          placeholder="Search waves..."
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select className="filter-input" value={filters.status || ''} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {error && <div className="empty-state"><p>Error: {error}</p></div>}
        <DataTable
          data={waves}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/waves/${row.id}`)}
          emptyMessage="No waves found. Create your first wave."
        />
        {waves.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input className="form-input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input className="form-input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingWave ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}