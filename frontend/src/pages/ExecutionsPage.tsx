import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_executions, get_pipelines, create_execution, cancel_execution } from '../api-client';
import { EXECUTION_STATUS_OPTIONS, EXECUTION_TRIGGER_OPTIONS } from '../types';
import type { ExecutionResponse, ExecutionListParams, CreateExecutionInput, PipelineResponse } from '../types';

export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState<CreateExecutionInput>({
    pipeline_id: '',
    trigger: 'manual',
    branch: '',
    commit_sha: '',
    tag: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_executions(filters);
      setExecutions(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPipelines = async () => {
    try {
      const response = await get_pipelines({ page_size: 100 });
      setPipelines(response.items);
    } catch (e) {
      console.error('Failed to load pipelines:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadPipelines();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_execution(formData);
      setExecutions([created, ...executions]);
      setToast('Execution triggered successfully');
      setShowCreateModal(false);
      setFormData({
        pipeline_id: '',
        trigger: 'manual',
        branch: '',
        commit_sha: '',
        tag: ''
      });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCancel = async (execution: ExecutionResponse) => {
    if (!window.confirm('Are you sure you want to cancel this execution?')) return;
    setCancelling(execution.id);
    try {
      const updated = await cancel_execution(execution.id);
      setExecutions(executions.map(e => e.id === updated.id ? updated : e));
      setToast('Execution cancelled successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getPipelineName = (pipelineId: string) => {
    const pipeline = pipelines.find(p => p.id === pipelineId);
    return pipeline ? pipeline.name : pipelineId;
  };

  const columns = [
    { key: 'execution_number' as keyof ExecutionResponse, header: 'Execution' },
    { 
      key: 'pipeline_id' as keyof ExecutionResponse, 
      header: 'Pipeline',
      render: (value: unknown) => getPipelineName(String(value))
    },
    { key: 'trigger' as keyof ExecutionResponse, header: 'Trigger' },
    { 
      key: 'status' as keyof ExecutionResponse, 
      header: 'Status',
      render: (value: unknown) => (
        <span className={`status-pill status-${value}`}>{String(value)}</span>
      )
    },
    { 
      key: 'started_at' as keyof ExecutionResponse, 
      header: 'Started',
      render: (value: unknown) => new Date(String(value)).toLocaleString()
    },
    { 
      key: 'duration_seconds' as keyof ExecutionResponse, 
      header: 'Duration',
      render: (value: unknown) => formatDuration(value as number | null)
    },
    {
      key: 'id' as keyof ExecutionResponse,
      header: 'Actions',
      render: (_: unknown, row: ExecutionResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${row.id}`)}>
            Details
          </button>
          {(row.status === 'pending' || row.status === 'running') && (
            <button 
              className="btn btn-sm btn-danger" 
              onClick={() => handleCancel(row)}
              disabled={cancelling === row.id}
            >
              {cancelling === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadData}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Trigger Execution
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Pipeline</label>
          <select
            className="select"
            value={filters.pipeline_id || ''}
            onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value })}
          >
            <option value="">All Pipelines</option>
            {pipelines.map(pipeline => (
              <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {EXECUTION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Trigger</label>
          <select
            className="select"
            value={filters.trigger || ''}
            onChange={(e) => setFilters({ ...filters, trigger: e.target.value as any })}
          >
            <option value="">All</option>
            {EXECUTION_TRIGGER_OPTIONS.map(trigger => (
              <option key={trigger} value={trigger}>{trigger}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={executions}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No executions found."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowCreateModal(false);
          }
        }}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Trigger Execution</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Pipeline *</label>
                  <select
                    className="form-select"
                    value={formData.pipeline_id}
                    onChange={(e) => setFormData({ ...formData, pipeline_id: e.target.value })}
                    required
                  >
                    <option value="">Select Pipeline</option>
                    {pipelines.map(pipeline => (
                      <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Trigger *</label>
                  <select
                    className="form-select"
                    value={formData.trigger}
                    onChange={(e) => setFormData({ ...formData, trigger: e.target.value as any })}
                    required
                  >
                    {EXECUTION_TRIGGER_OPTIONS.map(trigger => (
                      <option key={trigger} value={trigger}>{trigger}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Commit SHA</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.commit_sha}
                    onChange={(e) => setFormData({ ...formData, commit_sha: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tag</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.tag}
                    onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Trigger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}