import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_workflows, create_workflow, update_workflow, delete_workflow, start_workflow, pause_workflow } from '../api-client';
import type { WorkflowResponse, WorkflowCreate, WorkflowListParams } from '../types';
import { WORKFLOW_STATUS_OPTIONS, WORKFLOW_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkflowsPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WorkflowListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editWorkflow, setEditWorkflow] = useState<WorkflowResponse | null>(null);
  const [form, setForm] = useState<WorkflowCreate>({ name: '', workflow_type: 'customer_analytics' });
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const loadWorkflows = async (params: WorkflowListParams) => {
    setLoading(true);
    try {
      const res = await list_workflows(params);
      setWorkflows(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadWorkflows(filters); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_workflow(form);
      setToast('Workflow created');
      setModalOpen(false);
      setForm({ name: '', workflow_type: 'customer_analytics' });
      loadWorkflows(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editWorkflow) return;
    try {
      await update_workflow(editWorkflow.id, form);
      setToast('Workflow updated');
      setEditWorkflow(null);
      setModalOpen(false);
      loadWorkflows(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this workflow?')) return;
    try {
      await delete_workflow(id);
      setToast('Workflow deleted');
      loadWorkflows(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStart = async (id: string) => {
    setActionLoading(id);
    try {
      await start_workflow(id);
      setToast('Workflow started');
      loadWorkflows(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handlePause = async (id: string) => {
    setActionLoading(id);
    try {
      await pause_workflow(id);
      setToast('Workflow paused');
      loadWorkflows(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'workflow_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'total_runs', header: 'Runs' },
    { key: 'successful_runs', header: 'Success' },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {row.status !== 'active' && <button className="action-btn" onClick={() => handleStart(row.id)} disabled={actionLoading === row.id} title="Start"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg></button>}
        {row.status === 'active' && <button className="action-btn" onClick={() => handlePause(row.id)} disabled={actionLoading === row.id} title="Pause"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg></button>}
        <button className="action-btn" onClick={() => { setEditWorkflow(row); setForm({ name: row.name, description: row.description ?? undefined, workflow_type: row.workflow_type }); setModalOpen(true); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Workflows</h1><p className="page-subtitle">Automated workflow orchestration</p></div>
        <button className="btn btn-primary" onClick={() => { setEditWorkflow(null); setForm({ name: '', workflow_type: 'customer_analytics' }); setModalOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Workflow
        </button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as WorkflowListParams['status'], page: 1 }))}><option value="">All</option>{WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={workflows} columns={columns} loading={loading} onRowClick={row => navigate(`/workflows/${row.id}`)} emptyMessage="No workflows found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {workflows.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={workflows.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editWorkflow ? 'Edit Workflow' : 'Create Workflow'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.workflow_type} onChange={e => setForm(f => ({ ...f, workflow_type: e.target.value as WorkflowCreate['workflow_type'] }))}>{WORKFLOW_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={editWorkflow ? handleUpdate : handleCreate}>{editWorkflow ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}