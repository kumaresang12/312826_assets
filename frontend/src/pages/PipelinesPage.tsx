import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_pipelines, create_pipeline, update_pipeline, delete_pipeline } from '../api-client';
import { PIPELINE_STATUS_OPTIONS } from '../types';
import type { PipelineResponse, PipelineListParams, CreatePipelineInput } from '../types';

export default function PipelinesPage() {
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState<PipelineResponse | null>(null);
  const [formData, setFormData] = useState<CreatePipelineInput>({
    name: '',
    description: null,
    repository: '',
    branch: 'main',
    workflow_file: '',
    status: 'draft',
    auto_deploy: false
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_pipelines(filters);
      setPipelines(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const requestData = {
        ...formData,
        description: formData.description === null ? undefined : formData.description
      };
      if (editingPipeline) {
        const updated = await update_pipeline(editingPipeline.id, requestData);
        setPipelines(pipelines.map(p => p.id === updated.id ? updated : p));
        setToast('Pipeline updated successfully');
      } else {
        const created = await create_pipeline(requestData);
        setPipelines([created, ...pipelines]);
        setToast('Pipeline created successfully');
      }
      setShowCreateModal(false);
      setEditingPipeline(null);
      setFormData({
        name: '',
        description: null,
        repository: '',
        branch: 'main',
        workflow_file: '',
        status: 'draft',
        auto_deploy: false
      });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (pipeline: PipelineResponse) => {
    setEditingPipeline(pipeline);
    setFormData({
      name: pipeline.name,
      description: pipeline.description || null,
      repository: pipeline.repository,
      branch: pipeline.branch,
      workflow_file: pipeline.workflow_file,
      status: pipeline.status,
      auto_deploy: pipeline.auto_deploy
    });
    setShowCreateModal(true);
  };

  const handleDelete = async (pipeline: PipelineResponse) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(pipeline.id);
      setPipelines(pipelines.filter(p => p.id !== pipeline.id));
      setToast('Pipeline deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns = [
    { key: 'name' as keyof PipelineResponse, header: 'Name' },
    { key: 'repository' as keyof PipelineResponse, header: 'Repository' },
    { key: 'branch' as keyof PipelineResponse, header: 'Branch' },
    { 
      key: 'status' as keyof PipelineResponse, 
      header: 'Status',
      render: (value: unknown) => (
        <span className={`status-pill status-${value}`}>{String(value)}</span>
      )
    },
    { 
      key: 'last_execution_at' as keyof PipelineResponse, 
      header: 'Last Execution',
      render: (value: unknown) => value ? new Date(String(value)).toLocaleString() : 'Never'
    },
    { key: 'execution_count' as keyof PipelineResponse, header: 'Executions' },
    {
      key: 'id' as keyof PipelineResponse,
      header: 'Actions',
      render: (_: unknown, row: PipelineResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/pipelines/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadData}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Pipeline
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search pipelines..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {PIPELINE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={pipelines}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No pipelines found. Create your first pipeline to get started."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowCreateModal(false);
            setEditingPipeline(null);
          }
        }}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPipeline ? 'Edit Pipeline' : 'Create Pipeline'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Repository *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.repository}
                    onChange={(e) => setFormData({ ...formData, repository: e.target.value })}
                    required
                  />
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
                  <label className="form-label">Workflow File *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.workflow_file}
                    onChange={(e) => setFormData({ ...formData, workflow_file: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    {PIPELINE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={formData.auto_deploy}
                      onChange={(e) => setFormData({ ...formData, auto_deploy: e.target.checked })}
                    />
                    Auto Deploy
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingPipeline(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPipeline ? 'Update' : 'Create'}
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