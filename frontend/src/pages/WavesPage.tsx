import React, { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusPillClass = (status: WaveStatus) => {
  switch (status) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    wave_number: 1,
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planned',
    target_coverage: 80,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadWaves = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_waves({ status: statusFilter as WaveStatus || undefined });
      setWaves(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves();
  }, [statusFilter]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingWave(null);
    setForm({
      wave_number: 1,
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      status: 'planned',
      target_coverage: 80,
    });
    setModalOpen(true);
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      wave_number: wave.wave_number,
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status,
      target_coverage: wave.target_coverage,
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingWave) {
        const updateData: WaveUpdate = {
          name: form.name,
          description: form.description,
          start_date: form.start_date,
          end_date: form.end_date,
          status: form.status,
          target_coverage: form.target_coverage,
        };
        const updated = await update_wave(editingWave.id, updateData);
        setWaves(waves.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves([...waves, created]);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter(w => w.id !== id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #' },
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusPillClass(value as WaveStatus)}>{value}</span>,
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    {
      key: 'target_coverage',
      header: 'Target',
      render: (value) => `${value}%`,
    },
    {
      key: 'actual_coverage',
      header: 'Actual',
      render: (value) => value !== null ? `${value}%` : '-',
    },
    { key: 'component_count', header: 'Components' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={loadWaves}>🔄</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading waves...</div>
        ) : error ? (
          <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>
        ) : (
          <DataTable data={waves} columns={columns} keyField="id" />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Wave Number</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.wave_number}
                    onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" maxLength={100} value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" maxLength={500} value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date}
                    onChange={e => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date}
                    onChange={e => setForm({ ...form, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as WaveStatus })}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Coverage (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.target_coverage}
                    onChange={e => setForm({ ...form, target_coverage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingWave ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}