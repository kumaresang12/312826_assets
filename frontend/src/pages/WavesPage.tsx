import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    search: '',
    status: (searchParams.get('status') as WaveStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    description: '',
    sequence_order: 1,
    start_date: '',
    end_date: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_waves(filters);
      setWaves(data.items);
      setTotalPages(data.total_pages);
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
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_wave(form);
      showToast('Wave created', 'success');
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingWave) return;
    setSubmitting(true);
    try {
      const updateData: WaveUpdate = {
        name: form.name,
        description: form.description,
        sequence_order: form.sequence_order,
        start_date: form.start_date,
        end_date: form.end_date,
      };
      await update_wave(editingWave.id, updateData);
      showToast('Wave updated', 'success');
      setShowModal(false);
      setEditingWave(null);
      resetForm();
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"? This will fail if applications are assigned.`)) return;
    try {
      await delete_wave(wave.id);
      showToast('Wave deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (wave: WaveResponse, newStatus: WaveStatus) => {
    try {
      await update_wave(wave.id, { status: newStatus });
      showToast('Status updated', 'success');
      setStatusDropdown(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      name: wave.name,
      description: wave.description || '',
      sequence_order: wave.sequence_order,
      start_date: wave.start_date,
      end_date: wave.end_date,
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      sequence_order: 1,
      start_date: '',
      end_date: '',
    });
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'planned': return 'pill-gray';
      case 'active': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'cancelled': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<WaveResponse>[] = [
    {
      key: 'sequence_order',
      header: 'Order',
      render: (v) => <span className="wave-badge">{String(v)}</span>,
    },
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${getStatusClass(String(v))}`}
            style={{ cursor: 'pointer' }}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {String(v)}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {WAVE_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'start_date', header: 'Start Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'end_date', header: 'End Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'application_count', header: 'Apps', render: (v) => String(v) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/waves/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingWave(null); setShowModal(true); }}>
          + Add Wave
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as WaveStatus || undefined, page: 1 })}
          >
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={waves} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>
              Prev
            </button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>
              Next
            </button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Sequence Order</label>
                <input type="number" className="form-input" min={1} value={form.sequence_order} onChange={(e) => setForm({ ...form, sequence_order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">End Date</label>
                <input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingWave ? handleUpdate : handleCreate} disabled={submitting || !form.name || !form.start_date || !form.end_date}>
                {submitting ? 'Saving...' : editingWave ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}