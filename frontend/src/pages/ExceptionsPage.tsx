import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_exceptions, create_exception, update_exception, delete_exception, list_sync_jobs } from '../api-client';
import { SOURCE_SYSTEM_OPTIONS, EXCEPTION_TYPE_OPTIONS, SEVERITY_OPTIONS, EXCEPTION_STATUS_OPTIONS, EXCEPTION_UPDATE_STATUS_OPTIONS } from '../types';
import type { Exception, ExceptionCreate, ExceptionUpdate, ExceptionListParams, SourceSystem, ExceptionType, Severity, ExceptionStatus, ExceptionUpdateStatus, SyncJob } from '../types';
export default function ExceptionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [syncJobs, setSyncJobs] = useState<SyncJob[]>([]);
  const [filters, setFilters] = useState<ExceptionListParams>({
    exception_type: (searchParams.get('exception_type') as ExceptionType) || undefined,
    severity: (searchParams.get('severity') as Severity) || undefined,
    status: (searchParams.get('status') as ExceptionStatus) || undefined,
    source_system: (searchParams.get('source_system') as SourceSystem) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingException, setEditingException] = useState<Exception | null>(null);
  const [createForm, setCreateForm] = useState<ExceptionCreate>({ exception_type: 'DATA_MISMATCH', severity: 'MEDIUM', source_system: 'SAP_ERP', description: '', affected_sku: '', source_value: '', target_value: '', sync_job_id: null });
  const [editForm, setEditForm] = useState<ExceptionUpdate>({});
  const [actionPending, setActionPending] = useState<string | null>(null);
  const loadExceptions = async () => {
    setLoading(true);
    try {
      const res = await list_exceptions(filters);
      setExceptions(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadSyncJobs = async () => {
    try {
      const res = await list_sync_jobs({ page_size: 100 });
      setSyncJobs(res.items);
    } catch (_) {}
  };
  useEffect(() => { loadExceptions(); }, [filters]);
  useEffect(() => { loadSyncJobs(); }, []);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    try {
      await create_exception({ ...createForm, affected_sku: createForm.affected_sku || null, source_value: createForm.source_value || null, target_value: createForm.target_value || null, sync_job_id: createForm.sync_job_id || null });
      showToast('Exception created', 'success');
      setShowCreateModal(false);
      setCreateForm({ exception_type: 'DATA_MISMATCH', severity: 'MEDIUM', source_system: 'SAP_ERP', description: '', affected_sku: '', source_value: '', target_value: '', sync_job_id: null });
      loadExceptions();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!editingException) return;
    try {
      await update_exception(editingException.id, editForm);
      showToast('Exception updated', 'success');
      setShowEditModal(false);
      setEditingException(null);
      loadExceptions();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (exc: Exception) => {
    if (!window.confirm(`Delete exception "${exc.exception_number}"?`)) return;
    setActionPending(exc.id);
    try {
      await delete_exception(exc.id);
      showToast('Exception deleted', 'success');
      loadExceptions();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(null);
    }
  };
  const openEditModal = (exc: Exception) => {
    setEditingException(exc);
    setEditForm({ severity: exc.severity, status: exc.status === 'OPEN' || exc.status === 'UNDER_REVIEW' ? exc.status : undefined, resolution_notes: exc.resolution_notes || '' });
    setShowEditModal(true);
  };
  const getSeverityPill = (severity: Severity) => {
    const map: Record<Severity, string> = { LOW: 'pill-gray', MEDIUM: 'pill-yellow', HIGH: 'pill-orange', CRITICAL: 'pill-red' };
    return <span className={`pill ${map[severity]}`}>{severity}</span>;
  };
  const getStatusPill = (status: ExceptionStatus) => {
    const map: Record<ExceptionStatus, string> = { OPEN: 'pill-blue', UNDER_REVIEW: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red', AUTO_RESOLVED: 'pill-purple' };
    return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getSourcePill = (source: SourceSystem) => {
    const map: Record<SourceSystem, string> = { SAP_ERP: 'pill-blue', WMS: 'pill-green', PIM: 'pill-purple', SUPPLIER_PORTAL: 'pill-orange', MARKETPLACE: 'pill-teal' };
    return <span className={`pill ${map[source]}`}>{source.replace('_', ' ')}</span>;
  };
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();
  const columns: Column<Exception>[] = [
    { key: 'exception_number', header: 'Exception #' },
    { key: 'exception_type', header: 'Type', render: (v) => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as Severity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ExceptionStatus) },
    { key: 'source_system', header: 'Source', render: (v) => getSourcePill(v as SourceSystem) },
    { key: 'affected_sku', header: 'SKU', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exceptions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Exception</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.exception_type || ''} onChange={(e) => setFilters({ ...filters, exception_type: (e.target.value as ExceptionType) || undefined, page: 1 })}>
            <option value="">All</option>
            {EXCEPTION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: (e.target.value as Severity) || undefined, page: 1 })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as ExceptionStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {EXCEPTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Source System</label>
          <select className="filter-select" value={filters.source_system || ''} onChange={(e) => setFilters({ ...filters, source_system: (e.target.value as SourceSystem) || undefined, page: 1 })}>
            <option value="">All</option>
            {SOURCE_SYSTEM_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<Exception>
          data={exceptions}
          columns={columns}
          loading={loading}
          onRowClick={(exc) => navigate(`/exceptions/${exc.id}`)}
          actions={(exc) => (
            <>
              <button className="icon-btn" onClick={() => openEditModal(exc)} title="Edit">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </button>
              <button className="icon-btn danger" onClick={() => handleDelete(exc)} disabled={actionPending === exc.id} title="Delete">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </>
          )}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {exceptions.length} of {total} exceptions</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Exception</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Exception Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.exception_type} onChange={(e) => setCreateForm({ ...createForm, exception_type: e.target.value as ExceptionType })}>
                  {EXCEPTION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={createForm.severity} onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value as Severity })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source System <span className="required">*</span></label>
                <select className="form-select" value={createForm.source_system} onChange={(e) => setCreateForm({ ...createForm, source_system: e.target.value as SourceSystem })}>
                  {SOURCE_SYSTEM_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Affected SKU</label>
                <input className="form-input" value={createForm.affected_sku || ''} onChange={(e) => setCreateForm({ ...createForm, affected_sku: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Value</label>
                <input className="form-input" value={createForm.source_value || ''} onChange={(e) => setCreateForm({ ...createForm, source_value: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input className="form-input" value={createForm.target_value || ''} onChange={(e) => setCreateForm({ ...createForm, target_value: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Sync Job</label>
                <select className="form-select" value={createForm.sync_job_id || ''} onChange={(e) => setCreateForm({ ...createForm, sync_job_id: e.target.value || null })}>
                  <option value="">None</option>
                  {syncJobs.map((j) => <option key={j.id} value={j.id}>{j.job_number} - {j.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.description}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingException && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Exception</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: (e.target.value as Severity) || undefined })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {(editingException.status === 'OPEN' || editingException.status === 'UNDER_REVIEW') && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: (e.target.value as ExceptionUpdateStatus) || undefined })}>
                    {EXCEPTION_UPDATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}