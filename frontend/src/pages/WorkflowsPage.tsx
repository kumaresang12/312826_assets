import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_workflows, create_workflow, update_workflow, delete_workflow, activate_workflow, pause_workflow } from '../api-client';
import { WorkflowResponse, WorkflowCreate, WorkflowUpdate, WorkflowListParams, WORKFLOW_TYPE_OPTIONS, WORKFLOW_STATUS_OPTIONS, WorkflowType, WorkflowStatus } from '../types';
export default function WorkflowsPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<WorkflowListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editWF, setEditWF] = useState<WorkflowResponse | null>(null);
  const [form, setForm] = useState<WorkflowCreate>({ name: '', workflow_type: 'sequential' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { loadWorkflows(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadWorkflows = async () => { setLoading(true); try { const res = await list_workflows(filters); setWorkflows(res.items); setTotal(res.total); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleCreate = async () => { try { await create_workflow(form); setShowModal(false); setForm({ name: '', workflow_type: 'sequential' }); setToast({ message: 'Workflow created', type: 'success' }); loadWorkflows(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleUpdate = async () => { if (!editWF) return; try { const updateData: WorkflowUpdate = { name: form.name, description: form.description, definition: form.definition, trigger_config: form.trigger_config }; await update_workflow(editWF.id, updateData); setEditWF(null); setShowModal(false); setToast({ message: 'Workflow updated', type: 'success' }); loadWorkflows(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Delete this workflow?')) return; try { await delete_workflow(id); setToast({ message: 'Workflow deleted', type: 'success' }); loadWorkflows(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleActivate = async (id: string) => { setActionLoading(id); try { await activate_workflow(id); setToast({ message: 'Workflow activated', type: 'success' }); loadWorkflows(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(null); } };
  const handlePause = async (id: string) => { setActionLoading(id); try { await pause_workflow(id); setToast({ message: 'Workflow paused', type: 'success' }); loadWorkflows(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(null); } };
  const openEdit = (wf: WorkflowResponse) => { setEditWF(wf); setForm({ name: wf.name, workflow_type: wf.workflow_type, description: wf.description || '', definition: wf.definition, trigger_config: wf.trigger_config }); setShowModal(true); };
  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'workflow_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'last_modified_at', header: 'Last Modified', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/workflows/${row.id}`); }}>View</button>
        {(row.status === 'draft' || row.status === 'paused') && <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleActivate(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '▶️'}</button>}
        {row.status === 'active' && <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handlePause(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '⏸️'}</button>}
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Workflows</h1><p className="page-subtitle">Manage automation workflows</p></div><button className="btn btn-primary" onClick={() => { setEditWF(null); setForm({ name: '', workflow_type: 'sequential' }); setShowModal(true); }}>+ Add Workflow</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.workflow_type || ''} onChange={(e) => setFilters({ ...filters, workflow_type: e.target.value as WorkflowType || undefined, page: 1 })}><option value="">All Types</option>{WORKFLOW_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as WorkflowStatus || undefined, page: 1 })}><option value="">All Status</option>{WORKFLOW_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={workflows} columns={columns} loading={loading} emptyMessage="No workflows found" />
        {total > filters.page_size! && (<div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}><button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button><span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page}</span><button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button></div>)}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3 className="modal-title">{editWF ? 'Edit Workflow' : 'Create Workflow'}</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            {!editWF && (<div className="form-group"><label className="form-label required">Type</label><select className="form-input" value={form.workflow_type} onChange={(e) => setForm({ ...form, workflow_type: e.target.value as WorkflowType })}>{WORKFLOW_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>)}
            <div className="form-group"><label className="form-label">Definition (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.definition || {}, null, 2)} onChange={(e) => { try { setForm({ ...form, definition: JSON.parse(e.target.value) }); } catch {} }} /></div>
            <div className="form-group"><label className="form-label">Trigger Config (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.trigger_config || {}, null, 2)} onChange={(e) => { try { setForm({ ...form, trigger_config: JSON.parse(e.target.value) }); } catch {} }} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editWF ? handleUpdate : handleCreate}>{editWF ? 'Update' : 'Create'}</button></div>
        </div></div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}