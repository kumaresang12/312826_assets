import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_waves, list_applications, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus, ApplicationResponse } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getWaveStatusPillClass(status: WaveStatus): string {
  switch (status) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

export default function WavesPage() {
  const [searchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    application_id: searchParams.get('application_id') || undefined,
    status: (searchParams.get('status') as WaveStatus) || undefined
  });
  const [form, setForm] = useState<WaveCreate>({
    application_id: '',
    name: '',
    wave_number: 1,
    description: null,
    status: 'planned',
    start_date: null,
    end_date: null,
    rollout_percentage: 0
  });

  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const [wavesRes, appsRes] = await Promise.all([
        list_waves(params),
        list_applications({ page_size: 100 })
      ]);
      setWaves(wavesRes.items);
      setApplications(appsRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      application_id: filters.application_id || (applications[0]?.id || ''),
      name: '',
      wave_number: 1,
      description: null,
      status: 'planned',
      start_date: null,
      end_date: null,
      rollout_percentage: 0
    });
    setModalOpen(true);
  };

  const openEditModal = (wave: WaveResponse) => {
    setEditItem(wave);
    setForm({
      application_id: wave.application_id,
      name: wave.name,
      wave_number: wave.wave_number,
      description: wave.description,
      status: wave.status,
      start_date: wave.start_date,
      end_date: wave.end_date,
      rollout_percentage: wave.rollout_percentage
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: WaveUpdate = {
          name: form.name,
          wave_number: form.wave_number,
          description: form.description,
          status: form.status,
          start_date: form.start_date,
          end_date: form.end_date,
          rollout_percentage: form.rollout_percentage
        };
        const updated = await update_wave(editItem.id, updateData);
        setWaves(items => items.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated');
      } else {
        const created = await create_wave(form);
        setWaves(items => [...items, created]);
        setToast('Wave created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(items => items.filter(w => w.id !== id));
      setToast('Wave deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_number', header: 'Wave #' },
    { key: 'application_name', header: 'Application' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getWaveStatusPillClass(v as WaveStatus)}>{v}</span>
    },
    { key: 'rollout_percentage', header: 'Rollout %', render: (v) => `${v}%` },
    { key: 'start_date', header: 'Start Date', render: (v) => v || '-' },
    { key: 'end_date', header: 'End Date', render: (v) => v || '-' },
    { key: 'total_tasks', header: 'Tasks' },
    { key: 'completed_tasks', header: 'Completed' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>

      <div className="filters">
        <select
          className="filter-input"
          value={filters.application_id || ''}
          onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined }))}
        >
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as WaveStatus) || undefined }))}
        >
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <DataTable
          data={waves}
          columns={columns}
          loading={loading}
          emptyMessage="No waves found. Create your first wave!"
        />
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select
                    className="form-select"
                    value={form.application_id}
                    onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}
                  >
                    <option value="">Select application...</option>
                    {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}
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
                <label className="form-label required">Wave Number</label>
                <input
                  type="number"
                  className="form-input"
                  min={1}
                  max={10}
                  value={form.wave_number}
                  onChange={e => setForm(f => ({ ...f, wave_number: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || 'planned'}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as WaveStatus }))}
                >
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={100}
                  value={form.rollout_percentage || 0}
                  onChange={e => setForm(f => ({ ...f, rollout_percentage: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}