import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_pipeline_executions, get_pipeline_execution, cancel_pipeline_execution, retry_pipeline_execution, list_pipelines } from '../api-client';
import type { PipelineExecutionResponse, PipelineExecutionListParams, PipelineResponse } from '../types';
import { PIPELINE_EXECUTION_STATUS_OPTIONS } from '../types';
export default function PipelineExecutionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<PipelineExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailExecution, setDetailExecution] = useState<PipelineExecutionResponse | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineExecutionListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const loadExecutions = async () => {
    setLoading(true);
    try {
      const [eRes, pRes] = await Promise.all([list_pipeline_executions(filters), list_pipelines({ page_size: 100 })]);
      setExecutions(eRes.items);
      setMeta(eRes.meta);
      setPipelines(pRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (execId: string) => {
    try {
      const exec = await get_pipeline_execution(execId);
      setDetailExecution(exec);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailExecution(null);
      loadExecutions();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async (execId: string) => {
    setActionPending(execId);
    try {
      const updated = await cancel_pipeline_execution(execId);
      setExecutions(executions.map((e) => (e.id === updated.id ? updated : e)));
      if (detailExecution?.id === updated.id) setDetailExecution(updated);
      showToast('Execution cancelled', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(null);
    }
  };
  const handleRetry = async (execId: string) => {
    setActionPending(execId);
    try {
      const newExec = await retry_pipeline_execution(execId);
      navigate(`/executions/${newExec.id}`);
      showToast('Retry started', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(null);
    }
  };
  const getPipelineName = (pipelineId: string) => pipelines.find((p) => p.id === pipelineId)?.name || pipelineId.slice(0, 8) + '...';
  const columns: Column<PipelineExecutionResponse>[] = [
    { key: 'pipeline_id', header: 'Pipeline', render: (v) => getPipelineName(v as string) },
    { key: 'document_id', header: 'Document', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'current_step', header: 'Progress', render: (v, row) => `${v ?? 0}/${row.total_steps}` },
    { key: 'duration_ms', header: 'Duration', render: (v) => v ? `${v}ms` : '—' },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(v as string).toLocaleString() : '—' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          {(row.status === 'queued' || row.status === 'running') && (
            <button className="btn btn-sm btn-danger" onClick={() => handleCancel(row.id)} disabled={actionPending === row.id}>
              {actionPending === row.id ? '⏳' : '⏹️'}
            </button>
          )}
          {row.status === 'failed' && (
            <button className="btn btn-sm btn-secondary" onClick={() => handleRetry(row.id)} disabled={actionPending === row.id}>
              {actionPending === row.id ? '⏳' : '🔄'}
            </button>
          )}
        </div>
      ),
    },
  ];
  if (detailExecution) {
    const pipeline = pipelines.find((p) => p.id === detailExecution.pipeline_id);
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/executions')}>← Back to Executions</button>
        <div className="page-header">
          <div><h1 className="page-title">Execution Details</h1><p className="page-subtitle">Pipeline: {pipeline?.name || detailExecution.pipeline_id}</p></div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {(detailExecution.status === 'queued' || detailExecution.status === 'running') && (
              <button className="btn btn-danger" onClick={() => handleCancel(detailExecution.id)} disabled={actionPending === detailExecution.id}>
                {actionPending === detailExecution.id ? 'Cancelling...' : '⏹️ Cancel'}
              </button>
            )}
            {detailExecution.status === 'failed' && (
              <button className="btn btn-primary" onClick={() => handleRetry(detailExecution.id)} disabled={actionPending === detailExecution.id}>
                {actionPending === detailExecution.id ? 'Retrying...' : '🔄 Retry'}
              </button>
            )}
          </div>
        </div>
        <div className="detail-grid">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Information</h3></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${detailExecution.status}`}>{detailExecution.status}</span></span></div>
              <div className="detail-row"><span className="detail-label">Progress</span><span className="detail-value">{detailExecution.current_step ?? 0} / {detailExecution.total_steps}</span></div>
              <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{detailExecution.duration_ms ? `${detailExecution.duration_ms}ms` : '—'}</span></div>
              <div className="detail-row"><span className="detail-label">Started</span><span className="detail-value">{detailExecution.started_at ? new Date(detailExecution.started_at).toLocaleString() : '—'}</span></div>
              <div className="detail-row"><span className="detail-label">Completed</span><span className="detail-value">{detailExecution.completed_at ? new Date(detailExecution.completed_at).toLocaleString() : '—'}</span></div>
              {detailExecution.error_message && (<div className="detail-row"><span className="detail-label">Error</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{detailExecution.error_message}</span></div>)}
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Step Results</h3></div>
            <div className="card-body">
              <div className="progress-bar" style={{ marginBottom: '16px' }}><div className="progress-fill" style={{ width: `${((detailExecution.current_step ?? 0) / detailExecution.total_steps) * 100}%` }} /></div>
              <div className="step-list">
                {detailExecution.step_results.map((step) => (
                  <div key={step.step_order} className="step-item">
                    <div className="step-number" style={{ background: step.status === 'completed' ? 'var(--accent-green)' : step.status === 'failed' ? 'var(--accent-red)' : 'var(--bg-hover)' }}>{step.step_order}</div>
                    <div className="step-content">
                      <div className="step-title"><span className={`pill pill-${step.status}`}>{step.status}</span></div>
                      <div className="step-meta">{step.started_at && `Started: ${new Date(step.started_at).toLocaleTimeString()}`}</div>
                      {step.error_message && <div className="step-meta" style={{ color: 'var(--accent-red)' }}>{step.error_message}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Pipeline Executions</h1><p className="page-subtitle">Monitor pipeline execution history</p></div></div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <select className="select filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PipelineExecutionListParams['status'] || undefined, page: 1 })}><option value="">All Status</option>{PIPELINE_EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            <select className="select filter-select" value={filters.pipeline_id || ''} onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}><option value="">All Pipelines</option>{pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </div>
          <DataTable data={executions} columns={columns} loading={loading} onRowClick={(row) => navigate(`/executions/${row.id}`)} />
          {meta.total_pages > 1 && (<div className="pagination"><span className="pagination-info">Page {meta.page} of {meta.total_pages}</span><div className="pagination-controls"><button className="btn btn-sm btn-secondary" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button><button className="btn btn-sm btn-secondary" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button></div></div>)}
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}