import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline, list_documents } from '../api-client';
import type { PipelineResponse, PipelineListParams, PipelineCreateRequest, PipelineStatus, DocumentResponse } from '../types';
import { PIPELINE_STATUS_OPTIONS } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PipelineListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showExecute, setShowExecute] = useState<PipelineResponse | null>(null);
  const [editItem, setEditItem] = useState<PipelineResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [form, setForm] = useState<PipelineCreateRequest>({ name: '', status: 'draft', steps: [] });
  const [stepsJson, setStepsJson] = useState('[]');
  const [executeForm, setExecuteForm] = useState<{ document_id: string; parameters: string }>({ document_id: '', parameters: '{}' });
  const showToast = (message: string, type: 'success' | 'error' | 'info') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async (params: PipelineListParams) => {
    setLoading(true);
    try { const [res, docs] = await Promise.all([list_pipelines(params), list_documents({ page_size: 100 })]); setPipelines(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); setDocuments(docs.items); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setProcessing('create');
    try { const steps = JSON.parse(stepsJson); await create_pipeline({ ...form, steps }); showToast('Pipeline created', 'success'); setShowModal(false); setForm({ name: '', status: 'draft', steps: [] }); setStepsJson('[]'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setProcessing('edit');
    try { const steps = JSON.parse(stepsJson); await update_pipeline(editItem.id, { ...form, steps }); showToast('Pipeline updated', 'success'); setEditItem(null); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_pipeline(id); showToast('Pipeline deleted', 'success'); loadData(filters); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleExecute = async () => {
    if (!showExecute || !executeForm.document_id) { showToast('Select a document', 'error'); return; }
    setProcessing('execute');
    try { const params = JSON.parse(executeForm.parameters || '{}'); const exec = await execute_pipeline(showExecute.id, executeForm.document_id, params); showToast('Pipeline executed', 'success'); setShowExecute(null); navigate(`/executions/${exec.id}`); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const openEdit = (item: PipelineResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', status: item.status, steps: item.steps, default_parameters: item.default_parameters }); setStepsJson(JSON.stringify(item.steps, null, 2)); };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}><span className="status-dot" />{String(v)}</span> },
    { key: 'steps', header: 'Steps', render: (v) => `${(v as unknown[]).length} steps` },
    { key: 'execution_count', header: 'Executions' },
    { key: 'last_executed_at', header: 'Last Run', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" title="View" onClick={() => navigate(`/pipelines/${row.id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        {row.status === 'active' && <button className="action-btn" title="Execute" onClick={() => { setShowExecute(row); setExecuteForm({ document_id: '', parameters: '{}' }); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg></button>}
        <button className="action-btn" title="Edit" onClick={() => openEdit(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header"><h1>Pipelines</h1><p>Configure processing pipelines</p><div className="page-actions"><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Pipeline</button></div></div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search pipelines..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PipelineStatus || undefined, page: 1 })}><option value="">All</option>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <DataTable data={pipelines} columns={columns} loading={loading} emptyMessage="No pipelines found." />
      {totalPages > 1 && <div className="pagination"><span className="pagination-info">Showing {pipelines.length} of {total}</span><div className="pagination-buttons"><button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button><button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button></div></div>}
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'Create Pipeline'}</h2><button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="input select" value={form.status || 'draft'} onChange={e => setForm({ ...form, status: e.target.value as PipelineStatus })}>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Steps (JSON)</label><textarea className="input" style={{ minHeight: 150, fontFamily: 'monospace' }} value={stepsJson} onChange={e => setStepsJson(e.target.value)} placeholder='[{"step_order": 1, "step_type": "extraction", "agent_id": "uuid"}]' /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={processing !== null}>{processing ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showExecute && (
        <div className="modal-overlay" onClick={() => setShowExecute(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Execute Pipeline</h2><button className="modal-close" onClick={() => setShowExecute(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <p style={{ marginBottom: 20, color: 'var(--text-secondary)' }}>Execute "{showExecute.name}" on a document</p>
              <div className="form-group"><label className="form-label required">Document</label><select className="input select" value={executeForm.document_id} onChange={e => setExecuteForm({ ...executeForm, document_id: e.target.value })}><option value="">Select document</option>{documents.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="input" style={{ fontFamily: 'monospace' }} value={executeForm.parameters} onChange={e => setExecuteForm({ ...executeForm, parameters: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExecute(null)}>Cancel</button><button className="btn btn-success" onClick={handleExecute} disabled={processing === 'execute'}>{processing === 'execute' ? 'Executing...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}