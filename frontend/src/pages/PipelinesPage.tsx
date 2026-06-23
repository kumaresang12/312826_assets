import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineStatus, DataSensitivity, PipelineType, ComplianceRequirement } from '../types';
import { PIPELINE_STATUS_OPTIONS, DATA_SENSITIVITY_OPTIONS, PIPELINE_TYPE_OPTIONS, COMPLIANCE_REQUIREMENT_OPTIONS } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({
    search: '',
    status: (searchParams.get('status') as PipelineStatus) || undefined,
    data_sensitivity: undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState<PipelineResponse | null>(null);
  const [formData, setFormData] = useState<PipelineCreate>({
    name: '',
    description: '',
    source_module: '',
    data_sensitivity: 'internal',
    pipeline_type: 'automated',
    priority_score: 50,
    compliance_requirements: [],
    transformation_rules: '',
    rollback_enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadPipelines = async (params: PipelineListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_pipelines(params);
      setPipelines(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPipelines(filters);
  }, [filters.status, filters.data_sensitivity]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      loadPipelines({ ...filters, search: value });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_pipeline(formData);
      showToast('Pipeline created successfully', 'success');
      setShowCreateModal(false);
      resetForm();
      loadPipelines(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingPipeline) return;
    setSaving(true);
    try {
      const updateData: PipelineUpdate = {
        name: formData.name,
        description: formData.description,
        data_sensitivity: formData.data_sensitivity,
        pipeline_type: formData.pipeline_type,
        priority_score: formData.priority_score,
        compliance_requirements: formData.compliance_requirements,
        transformation_rules: formData.transformation_rules,
        rollback_enabled: formData.rollback_enabled,
      };
      await update_pipeline(editingPipeline.id, updateData);
      showToast('Pipeline updated successfully', 'success');
      setShowEditModal(false);
      setEditingPipeline(null);
      resetForm();
      loadPipelines(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      showToast('Pipeline deleted successfully', 'success');
      loadPipelines(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleExecute = async (id: string) => {
    setExecuting(id);
    try {
      const job = await execute_pipeline(id);
      showToast('Pipeline execution started', 'success');
      navigate(`/jobs/${job.id}`);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setExecuting(null);
    }
  };
  const openEditModal = (pipeline: PipelineResponse) => {
    setEditingPipeline(pipeline);
    setFormData({
      name: pipeline.name,
      description: pipeline.description || '',
      source_module: pipeline.source_module,
      data_sensitivity: pipeline.data_sensitivity,
      pipeline_type: pipeline.pipeline_type,
      priority_score: pipeline.priority_score,
      compliance_requirements: pipeline.compliance_requirements as ComplianceRequirement[],
      transformation_rules: pipeline.transformation_rules || '',
      rollback_enabled: pipeline.rollback_enabled,
    });
    setShowEditModal(true);
  };
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      source_module: '',
      data_sensitivity: 'internal',
      pipeline_type: 'automated',
      priority_score: 50,
      compliance_requirements: [],
      transformation_rules: '',
      rollback_enabled: true,
    });
  };
  const getStatusPillClass = (status: PipelineStatus): string => {
    const map: Record<PipelineStatus, string> = {
      draft: 'pill-gray',
      pending_approval: 'pill-yellow',
      approved: 'pill-blue',
      running: 'pill-indigo',
      paused: 'pill-orange',
      completed: 'pill-green',
      failed: 'pill-red',
      rolled_back: 'pill-purple',
    };
    return map[status] || 'pill-gray';
  };
  const getSensitivityPillClass = (sensitivity: DataSensitivity): string => {
    const map: Record<DataSensitivity, string> = {
      restricted: 'pill-red',
      confidential: 'pill-orange',
      internal: 'pill-gray',
    };
    return map[sensitivity] || 'pill-gray';
  };
  const getPriorityBadgeClass = (score: number): string => {
    if (score >= 80) return 'priority-high';
    if (score >= 50) return 'priority-medium';
    return 'priority-low';
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'pipeline_number', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'source_module', header: 'Source Module' },
    {
      key: 'data_sensitivity',
      header: 'Sensitivity',
      render: (value) => <span className={`pill ${getSensitivityPillClass(value as DataSensitivity)}`}>{value}</span>,
    },
    { key: 'pipeline_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStatusPillClass(value as PipelineStatus)}`}>{value}</span>,
    },
    {
      key: 'priority_score',
      header: 'Priority',
      render: (value) => <span className={`priority-badge ${getPriorityBadgeClass(value as number)}`}>{value}</span>,
    },
    {
      key: 'last_run_at',
      header: 'Last Run',
      render: (value) => (value ? new Date(value as string).toLocaleString() : '-'),
    },
  ];
  const handleComplianceChange = (req: ComplianceRequirement, checked: boolean) => {
    setFormData((f) => ({
      ...f,
      compliance_requirements: checked
        ? [...(f.compliance_requirements || []), req]
        : (f.compliance_requirements || []).filter((r) => r !== req),
    }));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Pipeline</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search pipelines..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as PipelineStatus) || undefined }))}
          >
            <option value="">All Statuses</option>
            {PIPELINE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.data_sensitivity || ''}
            onChange={(e) => setFilters((f) => ({ ...f, data_sensitivity: (e.target.value as DataSensitivity) || undefined }))}
          >
            <option value="">All Sensitivities</option>
            {DATA_SENSITIVITY_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading">Loading pipelines...</div>
        ) : error ? (
          <div style={{ color: 'var(--color-error)' }}>Error: {error}</div>
        ) : (
          <DataTable<PipelineResponse>
            data={pipelines}
            columns={columns}
            onRowClick={(row) => navigate(`/pipelines/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/pipelines/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>Edit</button>
                {row.status === 'approved' && (
                  <button
                    className="btn btn-sm btn-success"
                    onClick={() => handleExecute(row.id)}
                    disabled={executing === row.id}
                  >
                    {executing === row.id ? 'Running...' : 'Run'}
                  </button>
                )}
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
              </div>
            )}
          />
        )}
      </div>
      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingPipeline(null); resetForm(); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showEditModal ? 'Edit Pipeline' : 'Create Pipeline'}</h2>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingPipeline(null); resetForm(); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Source Module</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.source_module}
                  onChange={(e) => setFormData((f) => ({ ...f, source_module: e.target.value }))}
                  disabled={showEditModal}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Data Sensitivity</label>
                <select
                  className="form-select"
                  value={formData.data_sensitivity}
                  onChange={(e) => setFormData((f) => ({ ...f, data_sensitivity: e.target.value as DataSensitivity }))}
                >
                  {DATA_SENSITIVITY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Pipeline Type</label>
                <select
                  className="form-select"
                  value={formData.pipeline_type}
                  onChange={(e) => setFormData((f) => ({ ...f, pipeline_type: e.target.value as PipelineType }))}
                >
                  {PIPELINE_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority Score (0-100)</label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={100}
                  value={formData.priority_score}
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
                <label className="form-label">Transformation Rules</label>
                <textarea
                  className="form-textarea"
                  value={formData.transformation_rules}
                  onChange={(e) => setFormData((f) => ({ ...f, transformation_rules: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox-label">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={formData.rollback_enabled}
                    onChange={(e) => setFormData((f) => ({ ...f, rollback_enabled: e.target.checked }))}
                  />
                  Enable Rollback
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingPipeline(null); resetForm(); }}>Cancel</button>
              <button className="btn btn-primary" onClick={showEditModal ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : showEditModal ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}