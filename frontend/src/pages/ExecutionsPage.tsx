import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_executions, create_execution, update_execution, delete_execution, list_applications } from '../api-client';
import type { ExecutionResponse, ExecutionCreate, ExecutionUpdate, ExecutionListParams, ApplicationResponse } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
function getStatusPill(status: string) {
  const styles: Record<string, string> = {
    pending: 'pill pill-gray',
    running: 'pill pill-blue',
    success: 'pill pill-green',
    failed: 'pill pill-red',
    rolled_back: 'pill pill-orange'
  };
  return <span className={styles[status] || 'pill pill-gray'}>{status.replace('_', ' ')}</span>;
}
export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ExecutionListParams>({
    application_id: undefined,
    status: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingExec, setEditingExec] = useState<ExecutionResponse | null>(null);
  const [form, setForm] = useState<ExecutionCreate>({
    application_id: '',
    notes: ''
  });
  const [editForm, setEditForm] = useState<ExecutionUpdate>({
    status: undefined,
    notes: '',
    error_message: null
  });
  const loadData = async (params: ExecutionListParams) => {
    setLoading(true);
    try {
      const [execRes, appRes] = await Promise.all([
        list_executions(params),
        list_applications({ page_size: 100 })
      ]);
      setExecutions(execRes.items);
      setTotal(execRes.total);
      setPage(execRes.page);
      setTotalPages(execRes.total_pages);
      setApplications(appRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof ExecutionListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingExec(null);
    setForm({
      application_id: applications.length > 0 ? applications[0].id : '',
      notes: ''
    });
    setShowModal(true);
  };
  const openEditModal = (exec: ExecutionResponse) => {
    setEditingExec(exec);
    setEditForm({
      status: exec.status,
      notes: exec.notes || '',
      error_message: exec.error_message
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingExec) {
        const updated = await update_execution(editingExec.id, editForm);
        setExecutions(exs => exs.map(e => e.id === updated.id ? updated : e));
        setToast('Execution updated');
      } else {
        const created = await create_execution(form);
        setExecutions(exs => [created, ...exs]);
        setTotal(t => t + 1);
        setToast('Execution started');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (exec: ExecutionResponse) => {
    if (!window.confirm(`Delete execution "${exec.execution_number}"?`)) return;
    try {
      await delete_execution(exec.id);
      setExecutions(exs => exs.filter(e => e.id !== exec.id));
      setTotal(t => t - 1);
      setToast('Execution deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'application_name', header: 'Application' },
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleString() : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Executions</h1>
        <button className="btn btn-primary" onClick={openCreateModal} disabled={applications.length === 0}>
          + New Execution
        </button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <select
          className="filter-input"
          value={filters.application_id || ''}
          onChange={e => handleFilterChange('application_id', e.target.value)}
        >
          <option value="">All Applications</option>
          {applications.map(a => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable<ExecutionResponse>
          data={executions}
          columns={columns}
          loading={loading}
          onEdit={openEditModal}
          onDelete={handleDelete}
          emptyMessage="No executions found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">
              Showing {executions.length} of {total} executions
            </span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Previous
              </button>
              <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingExec ? 'Edit Execution' : 'Start New Execution'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {editingExec ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-input"
                      value={editForm.status || ''}
                      onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ExecutionUpdate['status'] }))}
                    >
                      {EXECUTION_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={editForm.notes || ''}
                      onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Error Message</label>
                    <textarea
                      className="form-input"
                      value={editForm.error_message || ''}
                      onChange={e => setEditForm(f => ({ ...f, error_message: e.target.value || null }))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label required">Application</label>
                    <select
                      className="form-input"
                      value={form.application_id}
                      onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}
                    >
                      {applications.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!editingExec && !form.application_id}
              >
                {editingExec ? 'Update' : 'Start Execution'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}