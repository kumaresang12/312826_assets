import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import { WAVE_STATUS_OPTIONS } from '../types';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPill(status: WaveStatus) {
  const cls = status === 'planned' ? 'pill-gray' : status === 'in_progress' ? 'pill-blue' : status === 'completed' ? 'pill-green' : 'pill-yellow';
  return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
}

export default function WavesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    status: (searchParams.get('status') as WaveStatus) || undefined
  });
  const [form, setForm] = useState<WaveCreate>({
    wave_number: 1,
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planned'
  });

  const loadWaves = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const data = await list_waves(params);
      setWaves(data.items);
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

  const handleFilterChange = (key: keyof WaveListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    if (value) {
      setSearchParams({ [key]: value });
    } else {
      setSearchParams({});
    }
  };

  const openCreate = () => {
    setEditWave(null);
    setForm({ wave_number: 1, name: '', description: '', start_date: '', end_date: '', status: 'planned' });
    setShowModal(true);
  };

  const openEdit = (wave: WaveResponse) => {
    setEditWave(wave);
    setForm({
      wave_number: wave.wave_number,
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editWave) {
        const updateData: WaveUpdate = {
          name: form.name,
          description: form.description,
          start_date: form.start_date,
          end_date: form.end_date,
          status: form.status
        };
        await update_wave(editWave.id, updateData);
        setToast('Wave updated successfully');
      } else {
        await create_wave(form);
        setToast('Wave created successfully');
      }
      setShowModal(false);
      loadWaves(filters);
    } catch (e) {
      setToast((e as Error).message);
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

  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'bundle_count', header: 'Bundles' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading waves...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable
            data={waves}
            columns={columns}
            onRowClick={(wave) => navigate(`/bundles?wave_id=${wave.id}`)}
            emptyMessage="No waves found. Create your first wave to get started."
            actions={(wave) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(wave)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(wave.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Wave Number</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.wave_number}
                    onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })}
                    min={1}
                    max={99}
                    required
                    disabled={!!editWave}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.start_date}
                    onChange={e => setForm({ ...form, start_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.end_date}
                    onChange={e => setForm({ ...form, end_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as WaveStatus })}
                  >
                    {WAVE_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editWave ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}