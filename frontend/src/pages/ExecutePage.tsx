import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, execute_pipeline, list_migration_jobs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PipelineResponse, PipelineUpdate, MigrationJobResponse, DataSensitivity, PipelineType, ComplianceRequirement, JobStatus } from '../types';
import { DATA_SENSITIVITY_OPTIONS, PIPELINE_TYPE_OPTIONS, COMPLIANCE_REQUIREMENT_OPTIONS } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [jobs, setJobs] = useState<MigrationJobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<PipelineUpdate>({});
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [pipelineData, jobsData] = await Promise.all([
          get_pipeline(id),
          list_migration_jobs({ pipeline_id: id }),
        ]);
        setPipeline(pipelineData);
        setJobs(jobsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!pipeline) return;
    setFormData({
      name: pipeline.name,
      description: pipeline.description,
      data_sensitivity: pipeline.data_sensitivity,
      pipeline_type: pipeline.pipeline_type,
      priority_score: pipeline.priority_score,
      compliance_requirements: pipeline.compliance_requirements as ComplianceRequirement[],
      transformation_rules: pipeline.transformation_rules,
      rollback_enabled: pipeline.rollback_enabled,
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_pipeline(id, formData);
      setPipeline(updated);
      showToast('Pipeline updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleExecute = async () => {
    if (!id) return;
    setExecuting(true);
    try {
      const job = await execute_pipeline(id);
      showToast('Pipeline execution started', 'success');
      navigate(`/jobs/${job.id}`);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setExecuting(false);
    }
  };
  const handleComplianceChange = (req: ComplianceRequirement, checked: boolean) => {
    setFormData((f) => ({
      ...f,
      compliance_requirements: checked
        ? [...(f.compliance_requirements || []), req]
        : (f.compliance_requirements || []).filter((r) => r !== req),
    }));
  };
  const getStatusPillClass = (status: string): string => {
    const map: Record<string, string> = {
      draft: 'pill-gray',
      pending_approval: 'pill-yellow',
      approved: 'pill-blue',
      running: 'pill-indigo',
      paused: 'pill-orange',
      completed: 'pill-green',
      failed: 'pill-red',
      rolled_back: 'pill-purple',
      queued: 'pill-gray',
    };
    return map[status] || 'pill-gray';
  };
  const jobColumns: Column<MigrationJobResponse>[] = [
    { key: 'job_number', header: 'Job ID' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStatusPillClass(value as JobStatus)}`}>{value}</span>,
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-container">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span className="progress-text">{(value as number).toFixed(0)}%</span>
        </div>
      ),
    },
    { key: 'processed_records', header: 'Processed' },
    { key: 'failed_records', header: 'Failed' },
    {
      key: 'started_at',
      header: 'Started',
      render: (value) => (value ? new Date(value as string).toLocaleString() : '-'),
    },
  ];
  if (loading) return <div className="loading">Loading pipeline details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!pipeline) return null;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/pipelines')}>← Back to Pipelines</button>
      <div className="detail-header">
        <div>
          <div className="detail-title">{pipeline.name}</div>
          <div className="detail-subtitle">{pipeline.pipeline_number}</div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          {pipeline.status === 'approved' && (
            <button className="btn btn-success" onClick={handleExecute} disabled={executing}>
              {executing ? 'Starting...' : 'Run Pipeline'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item-label">Status</div>
            <div className="detail-item-value">
              <span className={`pill ${getStatusPillClass(pipeline.status)}`}>{pipeline.status}</span>
            </div>
          </div>
          <div>
            <div className="detail-item-label">Source Module</div>
            <div className="detail-item-value">{pipeline.source_module}</div>
          </div>
          <div>
            <div className="detail-item-label">Data Sensitivity</div>
            <div className="detail-item-value">{pipeline.data_sensitivity}</div>
          </div>
          <div>
            <div className="detail-item-label">Pipeline Type</div>
            <div className="detail-item-value">{pipeline.pipeline_type}</div>
          </div>
          <div>
            <div className="detail-item-label">Priority Score</div>
            <div className="detail-item-value">{pipeline.priority_score}</div>
          </div>
          <div>
            <div className="detail-item-label">Rollback Enabled</div>
            <div className="detail-item-value">{pipeline.rollback_enabled ? 'Yes' : 'No'}</div>
          </div>
          <div>
            <div className="detail-item-label">Total Records</div>
            <div className="detail-item-value">{pipeline.total_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Processed</div>
            <div className="detail-item-value">{pipeline.processed_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Failed</div>
            <div className="detail-item-value">{pipeline.failed_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Last Run</div>
            <div className="detail-item-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</div>
          </div>
          <div>
            <div className="detail-item-label">Created</div>
            <div className="detail-item-value">{new Date(pipeline.created_at).toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Updated</div>
            <div className="detail-item-value">{new Date(pipeline.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {pipeline.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-item-label">Description</div>
            <div className="detail-item-value">{pipeline.description}</div>
          </div>
        )}
        {pipeline.compliance_requirements && pipeline.compliance_requirements.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-item-label">Compliance Requirements</div>
            <div className="detail-item-value">{pipeline.compliance_requirements.join(', ')}</div>
          </div>
        )}
      </div>
      <h2 className="section-title">Execution History</h2>
      <div className="card">
        <DataTable<MigrationJobResponse>
          data={jobs}
          columns={jobColumns}
          onRowClick={(row) => navigate(`/jobs/${row.id}`)}
          actions={(row) => (
            <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/jobs/${row.id}`)}>View</button>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Data Sensitivity</label>
                <select
                  className="form-select"
                  value={formData.data_sensitivity || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, data_sensitivity: e.target.value as DataSensitivity }))}
                >
                  {DATA_SENSITIVITY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pipeline Type</label>
                <select
                  className="form-select"
                  value={formData.pipeline_type || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, pipeline_type: e.target.value as PipelineType }))}
                >
                  {PIPELINE_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority Score</label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={100}
                  value={formData.priority_score || 0}
                  onChange={(e) => setFormData((f) => ({ ...f, priority_score: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Compliance Requirements</label>
                <div className="form-checkbox-group">
                  {COMPLIANCE_REQUIREMENT_OPTIONS.map((req) => (
                    <label key={req} className="form-checkbox-label">
                      <input
                        type="checkbox"
                        className="form-checkbox"
                        checked={formData.compliance_requirements?.includes(req) || false}
                        onChange={(e) => handleComplianceChange(req, e.target.checked)}
                      />
                      {req}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-checkbox-label">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={formData.rollback_enabled || false}
                    onChange={(e) => setFormData((f) => ({ ...f, rollback_enabled: e.target.checked }))}
                  />
                  Enable Rollback
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}