import { useState, useEffect } from 'react';
import { list_validations, list_applications, create_validation, update_validation, delete_validation } from '../api-client';
import type { ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ApplicationResponse } from '../types';
import { VALIDATION_STATUS_OPTIONS, VALIDATION_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationsPage() {
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ValidationResponse | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({});
  const [form, setForm] = useState<ValidationCreate>({ application_id: '', validation_type: 'data_consistency' });
  const [editForm, setEditForm] = useState<ValidationUpdate>({});
  const loadData = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const [validationsRes, appsRes] = await Promise.all([
        list_validations({ ...params, page }),
        list_applications({ page_size: 100 })
      ]);
      setValidations(validationsRes.items);
      setTotal(validationsRes.total);
      setTotalPages(validationsRes.total_pages);
      setApps(appsRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleCreate = async () => {
    try {
      await create_validation(form);
      setModalOpen(false);
      setForm({ application_id: '', validation_type: 'data_consistency' });
      setToast('Validation created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_validation(editItem.id, editForm);
      setEditItem(null);
      setModalOpen(false);
      setToast('Validation updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try {
      await delete_validation(id);
      setToast('Validation deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (validation: ValidationResponse, status: ValidationResponse['status']) => {
    try {
      await update_validation(validation.id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (validation: ValidationResponse) => {
    setEditItem(validation);
    setEditForm({ status: validation.status, result_details: validation.result_details || '' });
    setModalOpen(true);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ application_id: apps[0]?.id || '', validation_type: 'data_consistency' });
    setModalOpen(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  const StatusPill = ({ validation }: { validation: ValidationResponse }) => {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <span className={`pill ${getStatusPill(validation.status)}`} onClick={() => setOpen(!open)}>{validation.status}</span>
        {open && (
          <div className="status-dropdown">
            {VALIDATION_STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => { handleStatusChange(validation, s); setOpen(false); }}>{s}</button>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<ValidationResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'validation_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (_, row) => <StatusPill validation={row} /> },
    { key: 'executed_at', header: 'Executed', render: (v) => v ? new Date(v as string).toLocaleString() : '—' }
  ];
  if (loading && validations.length === 0) return <div className="loading">Loading validations...</div>;
  return (
    <div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Validations ({total})</h3>
          <button className="btn btn-primary" onClick={openCreate}>+ New Validation</button>
        </div>
        <div className="filters-bar">
          <select className="filter-input" value={filters.application_id || ''} onChange={e => { setFilters(f => ({ ...f, application_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Applications</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.app_code}: {a.name}</option>)}
          </select>
          <select className="filter-input" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as ValidationListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-input" value={filters.validation_type || ''} onChange={e => { setFilters(f => ({ ...f, validation_type: e.target.value as ValidationListParams['validation_type'] || undefined })); setPage(1); }}>
            <option value="">All Types</option>
            {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        {validations.length === 0 ? (
          <div className="empty-state"><p>No validations found.</p><button className="btn btn-primary" onClick={openCreate}>Create Validation</button></div>
        ) : (
          <>
            <DataTable data={validations} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && !editItem && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Validation</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select application</option>{apps.map(a => <option key={a.id} value={a.id}>{a.app_code}: {a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Validation Type</label><select className="form-select" value={form.validation_type} onChange={e => setForm(f => ({ ...f, validation_type: e.target.value as ValidationCreate['validation_type'] }))}>{VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {modalOpen && editItem && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Validation</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ValidationUpdate['status'] }))}>{VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Result Details</label><textarea className="form-textarea" value={editForm.result_details || ''} onChange={e => setEditForm(f => ({ ...f, result_details: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}