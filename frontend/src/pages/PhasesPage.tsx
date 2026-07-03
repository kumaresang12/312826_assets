import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseRequest, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';

function PhasesPage() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<PhaseStatus | ''>('');
  const [showModal, setShowModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [formData, setFormData] = useState<PhaseRequest>({
    name: '',
    description: '',
    start_week: 1,
    end_week: 1,
    target_components: 1,
    status: 'not_started'
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadPhases();
  }, [statusFilter]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPhases = async () => {
    try {
      setLoading(true);
      const data = await get_phases(statusFilter || undefined);
      setPhases(data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPhase) {
        const updated = await update_phase(editingPhase.id, formData);
        setPhases(phases.map(p => p.id === updated.id ? updated : p));
        setToast('Phase updated successfully');
      } else {
        const created = await create_phase(formData);
        setPhases([created, ...phases]);
        setToast('Phase created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this phase?')) return;
    try {
      await delete_phase(id);
      setPhases(phases.filter(p => p.id !== id));
      setToast('Phase deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (phase: PhaseResponse, newStatus: PhaseStatus) => {
    try {
      const updated = await update_phase(phase.id, { ...phase, status: newStatus });
      setPhases(phases.map(p => p.id === updated.id ? updated : p));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingPhase(null);
    setFormData({
      name: '',
      description: '',
      start_week: 1,
      end_week: 1,
      target_components: 1,
      status: 'not_started'
    });
    setShowModal(true);
  };

  const openEditModal = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setFormData({
      name: phase.name,
      description: phase.description,
      start_week: phase.start_week,
      end_week: phase.end_week,
      target_components: phase.target_components,
      status: phase.status
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPhase(null);
  };

  const getStatusBadgeClass = (status: PhaseStatus) => {
    switch (status) {
      case 'not_started': return 'badge-gray';
      case 'in_progress': return 'badge-blue';
      case 'completed': return 'badge-green';
      case 'on_hold': return 'badge-orange';
      default: return 'badge-gray';
    }
  };

  const columns: Column<PhaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'start_week', header: 'Start Week' },
    { key: 'end_week', header: 'End Week' },
    { key: 'target_components', header: 'Target Components' },
    { key: 'completed_components', header: 'Completed' },
    {
      key: 'status',
      header: 'Status',
      render: (_, phase) => (
        <select
          value={phase.status}
          onChange={(e) => handleStatusChange(phase, e.target.value as PhaseStatus)}
          className={`badge ${getStatusBadgeClass(phase.status)}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {PHASE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="flex items-center gap-2">
          <div className="progress-bar" style={{ width: '60px' }}>
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span className="text-sm">{Number(value).toFixed(1)}%</span>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, phase) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/phases/${phase.id}`)}
            className="btn btn-sm btn-secondary"
          >
            View Details
          </button>
          <button
            onClick={() => openEditModal(phase)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(phase.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Phase
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PhaseStatus | '')}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {PHASE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={phases}
        columns={columns}
        loading={loading}
        emptyMessage="No phases found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPhase ? 'Edit Phase' : 'Create Phase'}
              </h2>
              <button onClick={closeModal} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-textarea"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Week *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.start_week}
                    onChange={(e) => setFormData({ ...formData, start_week: Number(e.target.value) })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Week *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.end_week}
                    onChange={(e) => setFormData({ ...formData, end_week: Number(e.target.value) })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Components *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.target_components}
                    onChange={(e) => setFormData({ ...formData, target_components: Number(e.target.value) })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as PhaseStatus })}
                    className="form-select"
                  >
                    {PHASE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPhase ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default PhasesPage;