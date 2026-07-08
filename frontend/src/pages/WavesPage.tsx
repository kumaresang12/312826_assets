import React, { useState, useEffect } from 'react';
import { get_waves, create_wave, update_wave, delete_wave } from '../api-client';
import { PHASE_OPTIONS, WAVE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import type { Wave, WaveCreateRequest, WaveUpdateRequest, WaveListParams } from '../types';
import DataTable from '../components/DataTable';

export default function WavesPage() {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingWave, setEditingWave] = useState<Wave | null>(null);
  const [createForm, setCreateForm] = useState<WaveCreateRequest>({
    name: '',
    phase: 'phase_0',
    status: 'planning',
    priority: 'medium',
    description: '',
    start_date: '',
    end_date: '',
  });
  const [editForm, setEditForm] = useState<WaveUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const loadWaves = async (params: WaveListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_waves(params);
      setWaves(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWaves(filters);
  }, [filters]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newWave = await create_wave(createForm);
      setWaves([...waves, newWave]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        phase: 'phase_0',
        status: 'planning',
        priority: 'medium',
        description: '',
        start_date: '',
        end_date: '',
      });
      setToast('Wave created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWave) return;
    try {
      const updatedWave = await update_wave(editingWave.id, editForm);
      setWaves(waves.map(w => w.id === updatedWave.id ? updatedWave : w));
      setEditingWave(null);
      setEditForm({});
      setToast('Wave updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter(w => w.id !== id));
      setToast('Wave deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleStatusUpdate = async (wave: Wave, newStatus: string) => {
    setUpdating(wave.id);
    try {
      const updatedWave = await update_wave(wave.id, { status: newStatus as any });
      setWaves(waves.map(w => w.id === updatedWave.id ? updatedWave : w));
      setToast('Status updated');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const columns = [
    {
      key: 'name' as keyof Wave,
      header: 'Name',
    },
    {
      key: 'phase' as keyof Wave,
      header: 'Phase',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>{value}</span>
      ),
    },
    {
      key: 'status' as keyof Wave,
      header: 'Status',
      render: (value: any, row: Wave) => (
        <select
          value={value}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className="select"
          disabled={updating === row.id}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {WAVE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'priority' as keyof Wave,
      header: 'Priority',
      render: (value: any) => (
        <span className={`status-pill priority-${value}`}>{value}</span>
      ),
    },
    {
      key: 'start_date' as keyof Wave,
      header: 'Start Date',
    },
    {
      key: 'end_date' as keyof Wave,
      header: 'End Date',
    },
    {
      key: 'component_count' as keyof Wave,
      header: 'Components',
    },
    {
      key: 'completion_percentage' as keyof Wave,
      header: 'Progress',
      render: (value: any) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{value}%</span>
        </div>
      ),
    },
    {
      key: 'id' as keyof Wave,
      header: 'Actions',
      render: (value: any, row: Wave) => (
        <div className="actions">
          <button
            onClick={() => {
              setEditingWave(row);
              setEditForm({
                name: row.name,
                status: row.status,
                priority: row.priority,
                description: row.description,
                start_date: row.start_date,
                end_date: row.end_date,
              });
            }}
            className="btn-icon"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn-icon btn-danger"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h2>Migration Waves</h2>
        <button onClick={() => setShowCreateModal(true)} className="btn">
          + Add Wave
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="select"
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>

        <button onClick={() => loadWaves(filters)} className="btn-icon" title="Refresh">
          🔄
        </button>
      </div>

      <DataTable
        data={waves}
        columns={columns}
        loading={loading}
        emptyMessage="No waves found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Wave</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select
                    className="select"
                    value={createForm.phase}
                    onChange={(e) => setCreateForm({ ...createForm, phase: e.target.value as any })}
                    required
                  >
                    {PHASE_OPTIONS.map(phase => (
                      <option key={phase} value={phase}>{phase}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    required
                  >
                    {WAVE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select
                    className="select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as any })}
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input
                    type="date"
                    className="input"
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Create Wave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingWave && (
        <div className="modal-overlay" onClick={() => setEditingWave(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Wave</h3>
              <button onClick={() => setEditingWave(null)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Keep current</option>
                    {WAVE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any })}
                  >
                    <option value="">Keep current</option>
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setEditingWave(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Wave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}