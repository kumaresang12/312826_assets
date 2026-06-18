import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function WavesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    target_test_coverage: 80,
    status: 'planned'
  });
  const [submitting, setSubmitting] = useState(false);

  const statusFilter = (searchParams.get('status') as WaveStatus) || '';

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_waves({ status: statusFilter || undefined });
      setWaves(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreate = () => {
    setEditWave(null);
    setForm({ name: '', description: '', start_date: '', end_date: '', target_test_coverage: 80, status: 'planned' });
    setModalOpen(true);
  };

  const openEdit = (wave: WaveResponse) => {
    setEditWave(wave);
    setForm({
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      target_test_coverage: wave.target_test_coverage,
      status: wave.status
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editWave) {
        const updated = await update_wave(editWave.id, form as WaveUpdate);
        setWaves(prev => prev.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves(prev => [...prev, created]);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setWaves(prev => prev.filter(w => w.id !== wave.id));
      setToast('Wave deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<WaveStatus, string> = {
      planned: 'pill-gray',
      in_progress: 'pill-blue',
      completed: 'pill-green',
      blocked: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'target_test_coverage', header: 'Target Coverage', render: (v) => `${v}%` },
    { key: 'component_count', header: 'Components' }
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
            className="select"
            value={statusFilter}
            onChange={(e) => {
              if (e.target.value) {
                setSearchParams({ status: e.target.value });
              } else {
                setSearchParams({});
              }
            }}
          >
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading waves...</div>
      ) : (
        <DataTable data={waves} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Test Coverage (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="100" required value={form.target_test_coverage} onChange={e => setForm({...form, target_test_coverage: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as WaveStatus})}>
                    {WAVE_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}