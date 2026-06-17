import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_executions, create_execution, update_execution, list_applications, list_waves } from '../api-client';
import type { ExecutionResponse, ExecutionCreate, ExecutionUpdate, ExecutionListParams, ExecutionStatus, ApplicationResponse, WaveResponse } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({
    application_id: undefined,
    wave_id: undefined,
    status: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedExecution, setSelectedExecution] = useState<ExecutionResponse | null>(null);
  const [createForm, setCreateForm] = useState<ExecutionCreate>({
    application_id: '',
    wave_id: null,
    notes: '',
  });
  const [statusForm, setStatusForm] = useState<ExecutionUpdate>({
    status: 'queued',
    error_message: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [appsData, wavesData] = await Promise.all([
          list_applications({ page_size: 100 }),
          list_waves({ page_size: 100 }),
        ]);
        setApplications(appsData.items);
        setWaves(wavesData.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadRefs();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_executions(filters);
      setExecutions(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreateExecution = async () => {
    if (!createForm.application_id) return;
    setSubmitting(true);
    try {
      await create_execution(createForm);
      showToast('Execution started', 'success');
      setShowCreateModal(false);
      setCreateForm({ application_id: '', wave_id: null, notes: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdateStatus = async () => {
    if (!selectedExecution) return;
    setSubmitting(true);
    try {
      await update_execution(selectedExecution.id, statusForm);
      showToast('Status updated', 'success');
      setShowStatusModal(false);
      setSelectedExecution(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleCancel = async (exec: ExecutionResponse) => {
    if (!window.confirm(`Cancel execution ${exec.execution_number}?`)) return;
    try {
      await update_execution(exec.id, { status: 'cancelled' });
      showToast('Execution cancelled', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openStatusModal = (exec: ExecutionResponse) => {
    setSelectedExecution(exec);
    setStatusForm({
      status: exec.status,
      error_message: exec.error_message || '',
      notes: exec.notes || '',
    });
    setShowStatusModal(true);
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'queued': return 'pill-gray';
      case 'running': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'cancelled': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'application_name', header: 'Application' },
    { key: 'wave_name', header: 'Wave', render: (v) => v ? String(v) : '—' },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <span
          className={`pill ${getStatusClass(String(v))}`}
          style={{ cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); openStatusModal(row); }}
        >
          {String(v)}
        </span>
      ),
    },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'duration_minutes', header: 'Duration', render: (v) => v !== null ? `${v} min` : '—' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/executions/${row.id}`)} title="View">👁️</button>
          {(row.status === 'queued' || row.status === 'running') && (
            <button className="icon-btn danger" onClick={() => handleCancel(row)} title="Cancel">❌</button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Executions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Start Execution
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <select
            className="filter-select"
            value={filters.application_id || ''}
            onChange={(e) => setFilters({ ...filters, application_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Applications</option>
            {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.wave_id || ''}
            onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as ExecutionStatus || undefined, page: 1 })}
          >
            <option value="">All Statuses</option>
            {EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={executions} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>
              Prev
            </button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>
              Next
            </button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Start Migration Execution</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={createForm.application_id} onChange={(e) => setCreateForm({ ...createForm, application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={createForm.wave_id || ''} onChange={(e) => setCreateForm({ ...createForm, wave_id: e.target.value || null })}>
                  <option value="">No wave</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateExecution} disabled={submitting || !createForm.application_id}>
                {submitting ? 'Starting...' : 'Start Execution'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showStatusModal && selectedExecution && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Execution Status</h3>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as ExecutionStatus })}>
                  {EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-textarea" value={statusForm.error_message || ''} onChange={(e) => setStatusForm({ ...statusForm, error_message: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={statusForm.notes || ''} onChange={(e) => setStatusForm({ ...statusForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateStatus} disabled={submitting}>
                {submitting ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}