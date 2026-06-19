import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_validations, list_workloads, create_validation, update_validation, delete_validation } from '../api-client';
import { VALIDATION_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import type { ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, WorkloadResponse, ValidationType, ValidationStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPill(status: ValidationStatus) {
  const colors: Record<ValidationStatus, string> = { not_started: 'gray', in_progress: 'blue', passed: 'green', failed: 'red', blocked: 'orange' };
  return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
export default function ValidationsPage() {
  const [searchParams] = useSearchParams();
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [workloads, setWorkloads] = useState<WorkloadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ValidationListParams>({
    workload_id: undefined,
    validation_type: undefined,
    status: (searchParams.get('status') as ValidationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ValidationResponse | null>(null);
  const [form, setForm] = useState<ValidationCreate>({ workload_id: '', validation_type: 'performance', title: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadWorkloads = async () => {
    try {
      const res = await list_workloads({ page_size: 100 });
      setWorkloads(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const res = await list_validations(params);
      setValidations(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWorkloads();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const openCreate = () => {
    setEditingItem(null);
    setForm({ workload_id: workloads[0]?.id || '', validation_type: 'performance', title: '' });
    setModalOpen(true);
  };
  const openEdit = (item: ValidationResponse) => {
    setEditingItem(item);
    setForm({ workload_id: item.workload_id, validation_type: item.validation_type, title: item.title, description: item.description || '', acceptance_criteria: item.acceptance_criteria || '', scheduled_date: item.scheduled_date || '', assigned_to: item.assigned_to || '' });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const updateData: ValidationUpdate = {
          ...form,
          status: (document.getElementById('edit-val-status') as HTMLSelectElement)?.value as ValidationStatus,
          completed_date: (document.getElementById('edit-val-completed') as HTMLInputElement)?.value || undefined,
          result_notes: (document.getElementById('edit-val-notes') as HTMLTextAreaElement)?.value || undefined,
        };
        await update_validation(editingItem.id, updateData);
        showToast('Validation updated', 'success');
      } else {
        await create_validation(form);
        showToast('Validation created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try {
      await delete_validation(id);
      showToast('Validation deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ValidationResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'workload_name', header: 'Workload' },
    { key: 'validation_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ValidationStatus) },
    { key: 'scheduled_date', header: 'Scheduled', render: (v) => v ? String(v) : '-' },
    { key: 'completed_date', header: 'Completed', render: (v) => v ? String(v) : '-' },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v ? String(v) : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Validation</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.workload_id || ''} onChange={e => setFilters(f => ({ ...f, workload_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Workloads</option>
          {workloads.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="filter-select" value={filters.validation_type || ''} onChange={e => setFilters(f => ({ ...f, validation_type: e.target.value as ValidationType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ValidationStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable
        data={validations}
        columns={columns}
        loading={loading}
        emptyMessage="No validations found. Click +Add Validation to create one."
        actions={(row) => (
          <>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingItem ? 'Edit Validation' : 'Add Validation'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Workload</label>
                <select className="form-select" value={form.workload_id} onChange={e => setForm({ ...form, workload_id: e.target.value })} disabled={!!editingItem}>
                  <option value="">Select workload...</option>
                  {workloads.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={form.validation_type} onChange={e => setForm({ ...form, validation_type: e.target.value as ValidationType })}>
                  {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              {editingItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select id="edit-val-status" className="form-select" defaultValue={editingItem.status}>
                    {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Acceptance Criteria</label>
                <textarea className="form-textarea" value={form.acceptance_criteria || ''} onChange={e => setForm({ ...form, acceptance_criteria: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Scheduled Date</label>
                  <input type="date" className="form-input" value={form.scheduled_date || ''} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} />
                </div>
                {editingItem && (
                  <div className="form-group">
                    <label className="form-label">Completed Date</label>
                    <input id="edit-val-completed" type="date" className="form-input" defaultValue={editingItem.completed_date || ''} />
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input type="text" className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              {editingItem && (
                <div className="form-group">
                  <label className="form-label">Result Notes</label>
                  <textarea id="edit-val-notes" className="form-textarea" defaultValue={editingItem.result_notes || ''} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}