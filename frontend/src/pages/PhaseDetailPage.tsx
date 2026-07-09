import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_migration_phase, get_services, update_migration_phase } from '../api-client';
import type { MigrationPhaseResponse, ServiceResponse, MigrationPhaseRequest } from '../types';
import { MIGRATION_PHASE_STATUS_OPTIONS } from '../types';

export default function PhaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<MigrationPhaseResponse | null>(null);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<MigrationPhaseRequest>({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planning',
    success_criteria: null
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [phaseData, servicesData] = await Promise.all([
        get_migration_phase(id),
        get_services({ phase_id: id })
      ]);
      setPhase(phaseData);
      setServices(servicesData.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = async () => {
    if (!phase) return;
    try {
      const updatedPhase = await update_migration_phase(phase.id, form);
      setPhase(updatedPhase);
      setShowEditModal(false);
      setToast('Migration phase updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!phase) return;
    setForm({
      name: phase.name,
      description: phase.description,
      start_date: phase.start_date,
      end_date: phase.end_date,
      status: phase.status,
      success_criteria: phase.success_criteria
    });
    setShowEditModal(true);
  };

  const serviceColumns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Service Name' },
    {
      key: 'service_type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    {
      key: 'migration_status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'estimated_effort_days', header: 'Effort (Days)' },
    { key: 'deployment_count', header: 'Deployments' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-primary" onClick={() => navigate(`/services/${row.id}`)}>
          View Details
        </button>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading phase details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!phase) return <div className="error">Phase not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{phase.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/phases')}>
            Back to Phases
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit Phase
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`badge badge-${phase.status}`}>{phase.status}</span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Start Date</div>
          <div className="detail-value">{phase.start_date}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">End Date</div>
          <div className="detail-value">{phase.end_date}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Progress</div>
          <div className="detail-value">
            <div className="progress-bar" style={{ marginBottom: '0.25rem' }}>
              <div className="progress-fill" style={{ width: `${phase.progress_percentage}%` }}></div>
            </div>
            {phase.progress_percentage}%
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Service Count</div>
          <div className="detail-value">{phase.service_count}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(phase.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {phase.description && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3>Description</h3>
          </div>
          <div className="card-body">
            {phase.description}
          </div>
        </div>
      )}

      {phase.success_criteria && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3>Success Criteria</h3>
          </div>
          <div className="card-body">
            {phase.success_criteria}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3>Services in this Phase ({services.length})</h3>
        </div>
        <div className="card-body">
          <DataTable
            data={services}
            columns={serviceColumns}
            emptyMessage="No services assigned to this phase."
          />
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Migration Phase</h3>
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
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update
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