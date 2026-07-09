import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_migration_phases, create_migration_phase, update_migration_phase, delete_migration_phase } from '../api-client';
import type { MigrationPhaseResponse, MigrationPhaseRequest, MigrationPhaseListParams } from '../types';
import { MIGRATION_PHASE_STATUS_OPTIONS } from '../types';

export default function MigrationPhasesPage() {
  const [phases, setPhases] = useState<MigrationPhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState<MigrationPhaseResponse | null>(null);
  const [form, setForm] = useState<MigrationPhaseRequest>({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planning',
    success_criteria: null
  });
  const [filters, setFilters] = useState<MigrationPhaseListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const loadData = async (params: MigrationPhaseListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_migration_phases(params);
      setPhases(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const status = searchParams.get('status');
    const initialFilters: MigrationPhaseListParams = {};
    if (status) {
      initialFilters.status = status as any;
    }
    setFilters(initialFilters);
    loadData(initialFilters);
  }, [searchParams]);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleCreate = async () => {
    try {
      const newPhase = await create_migration_phase(form);
      setPhases([...phases, newPhase]);
      setShowModal(false);
      setForm({
        name: '',
        description: '',
        start_date: '',
        end_date: '',
        status: 'planning',
        success_criteria: null
      });
      setToast('Migration phase created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingPhase) return;
    try {
      const updatedPhase = await update_migration_phase(editingPhase.id, form);
      setPhases(phases.map(p => p.id === editingPhase.id ? updatedPhase : p));
      setShowModal(false);
      setEditingPhase(null);
      setToast('Migration phase updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this migration phase?')) return;
    try {
      await delete_migration_phase(id);
      setPhases(phases.filter(p => p.id !== id));
      setToast('Migration phase deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingPhase(null);
    setForm({
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      status: 'planning',
      success_criteria: null
    });
    setShowModal(true);
  };

  const openEditModal = (phase: MigrationPhaseResponse) => {
    setEditingPhase(phase);
    setForm({
      name: phase.name,
      description: phase.description,
      start_date: phase.start_date,
      end_date: phase.end_date,
      status: phase.status,
      success_criteria: phase.success_criteria
    });
    setShowModal(true);
  };

  const columns: Column<MigrationPhaseResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }}></div>
          </div>
          <span style={{ fontSize: '0.75rem' }}>{value}%</span>
        </div>
      )
    },
    { key: 'service_count', header: 'Services' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/phases/${row.id}`)}>
            View Details
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Phase
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {MIGRATION_PHASE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={phases}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No migration phases found."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPhase ? 'Edit Migration Phase' : 'Create Migration Phase'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-control"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-control"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                >
                  {MIGRATION_PHASE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Success Criteria</label>
                <textarea
                  className="form-control"
                  value={form.success_criteria || ''}
                  onChange={(e) => setForm({ ...form, success_criteria: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editingPhase ? handleEdit : handleCreate}>
                {editingPhase ? 'Update' : 'Create'}
              </button>
            </div>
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