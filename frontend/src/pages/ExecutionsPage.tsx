import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_executions, create_execution, update_execution, delete_execution, list_applications, list_waves } from '../api-client';
import type { Execution, ExecutionCreate, ExecutionUpdate, ExecutionListParams, ExecutionStatus, Application, Wave } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ExecutionStatus, string> = { scheduled: 'pill-gray', running: 'pill-blue', paused: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({
    application_id: searchParams.get('application_id') || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    status: searchParams.get('status') as ExecutionStatus || undefined,
    page: 1, page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingExec, setEditingExec] = useState<Execution | null>(null);
  const [createForm, setCreateForm] = useState<ExecutionCreate>({ application_id: '', wave_id: null, scheduled_start: '', notes: null });
  const [editForm, setEditForm] = useState<ExecutionUpdate>({});
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [execRes, appRes, waveRes] = await Promise.all([list_executions(filters), list_applications({ page_size: 100 }), list_waves()]);
      setExecutions(execRes.items);
      setTotal(execRes.total);
      setTotalPages(execRes.total_pages);
      setApplications(appRes.items);
      setWaves(waveRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_execution(createForm);
      setShowCreateModal(false);
      setCreateForm({ application_id: '', wave_id: null, scheduled_start: '', notes: null });
      setToast('Execution created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingExec) return;
    try {
      await update_execution(editingExec.id, editForm);
      setEditingExec(null);
      setToast('Execution updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this execution?')) return;
    try { await delete_execution(id); setToast('Execution deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (exec: Execution, newStatus: ExecutionStatus) => {
    try {
      await update_execution(exec.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDateTime = (dt: string | null) => dt ? new Date(dt).toLocaleString() : '-';
  const columns: Column<Execution>[] = [
    { key: 'execution_number', header: 'Exec #' },
    { key: 'application_name', header: 'Application' },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <button className={`pill ${statusColors[v as ExecutionStatus]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{v}</button>
        {statusDropdown === row.id && (
          <div className="status-menu">
            {EXECUTION_STATUS_OPTIONS.map(s => <button key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>{s}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'scheduled_start', header: 'Scheduled', render: (v) => formatDateTime(v as string) },
    { key: 'actual_start', header: 'Started', render: (v) => formatDateTime(v as string | null) },
    { key: 'validation_passed', header: 'Valid', render: (v) => v === true ? <span className="check-icon">✓</span> : v === false ? <span className="x-icon">✗</span> : <span className="dash-icon">—</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Execution</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ExecutionStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {EXECUTION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <>
          <DataTable data={executions} columns={columns} onRowClick={exec => navigate(`/executions/${exec.id}`)} actions={exec => (
            <div className="actions">
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${exec.id}`)}>View</button>
              <button className="icon-btn" onClick={() => { setEditingExec(exec); setEditForm({ status: exec.status, scheduled_start: exec.scheduled_start, actual_start: exec.actual_start, actual_end: exec.actual_end, downtime_minutes: exec.downtime_minutes, rollback_performed: exec.rollback_performed, validation_passed: exec.validation_passed, notes: exec.notes, configuration_doc_url: exec.configuration_doc_url }); }}>✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(exec.id)}>🗑️</button>
            </div>
          )} />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Execution</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={createForm.application_id} onChange={e => setCreateForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select...</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={createForm.wave_id || ''} onChange={e => setCreateForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Scheduled Start</label><input className="form-input" type="datetime-local" value={createForm.scheduled_start.slice(0, 16)} onChange={e => setCreateForm(f => ({ ...f, scheduled_start: e.target.value + ':00Z' }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingExec && (
        <div className="modal-overlay" onClick={() => setEditingExec(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Execution</h2><button className="modal-close" onClick={() => setEditingExec(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ExecutionStatus }))}>{EXECUTION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Scheduled Start</label><input className="form-input" type="datetime-local" value={(editForm.scheduled_start || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, scheduled_start: e.target.value + ':00Z' }))} /></div>
              <div className="form-group"><label className="form-label">Actual Start</label><input className="form-input" type="datetime-local" value={(editForm.actual_start || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, actual_start: e.target.value ? e.target.value + ':00Z' : null }))} /></div>
              <div className="form-group"><label className="form-label">Actual End</label><input className="form-input" type="datetime-local" value={(editForm.actual_end || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, actual_end: e.target.value ? e.target.value + ':00Z' : null }))} /></div>
              <div className="form-group"><label className="form-label">Downtime (min)</label><input className="form-input" type="number" value={editForm.downtime_minutes ?? ''} onChange={e => setEditForm(f => ({ ...f, downtime_minutes: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.rollback_performed || false} onChange={e => setEditForm(f => ({ ...f, rollback_performed: e.target.checked }))} /><label>Rollback Performed</label></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.validation_passed === true} onChange={e => setEditForm(f => ({ ...f, validation_passed: e.target.checked ? true : null }))} /><label>Validation Passed</label></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Config Doc URL</label><input className="form-input" value={editForm.configuration_doc_url || ''} onChange={e => setEditForm(f => ({ ...f, configuration_doc_url: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingExec(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}