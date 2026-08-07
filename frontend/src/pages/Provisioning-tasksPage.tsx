import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_provisioning_tasks, create_provisioning_task, update_provisioning_task, delete_provisioning_task, retry_provisioning_task, list_employees } from '../api-client';
import type { ProvisioningTaskResponse, ProvisioningTaskCreate, ProvisioningTaskUpdate, ProvisioningTaskListParams, EmployeeResponse, SystemType, ProvisioningStatus, Priority } from '../types';
import { SYSTEM_TYPE_OPTIONS, PROVISIONING_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProvisioningTasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<ProvisioningTaskResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProvisioningTaskListParams>({
    status: (searchParams.get('status') as ProvisioningStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProvisioningTaskResponse | null>(null);
  const [form, setForm] = useState<ProvisioningTaskCreate>({
    employee_id: '',
    system_type: 'okta',
    priority: 'medium',
    notes: ''
  });
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);
  const loadData = async (params: ProvisioningTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_provisioning_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadEmployees = async () => {
    try {
      const res = await list_employees({ page_size: 100 });
      setEmployees(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
    loadEmployees();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ employee_id: '', system_type: 'okta', priority: 'medium', notes: '' });
    setShowModal(true);
  };
  const openEdit = (item: ProvisioningTaskResponse) => {
    setEditItem(item);
    setForm({ employee_id: item.employee_id, system_type: item.system_type, priority: item.priority, notes: item.notes || '' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ProvisioningTaskUpdate = { priority: form.priority, notes: form.notes || null };
        const updated = await update_provisioning_task(editItem.id, updateData);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated');
      } else {
        const created = await create_provisioning_task(form);
        setTasks(prev => [created, ...prev]);
        setToast('Task created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_provisioning_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      const updated = await retry_provisioning_task(id);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setToast('Retry initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRetrying(null);
    }
  };
  const columns: Column<ProvisioningTaskResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'system_type', header: 'System', render: v => <span className="pill">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'retry_count', header: 'Retries', render: (v, row) => `${v}/${row.max_retries}` },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
        {row.status === 'failed' && (
          <button className="btn-icon" onClick={() => handleRetry(row.id)} disabled={retrying === row.id} title="Retry">
            {retrying === row.id ? '⏳' : '🔄'}
          </button>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Provisioning Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Employee</label>
          <select className="filter-select" value={filters.employee_id || ''} onChange={e => setFilters(f => ({ ...f, employee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">System</label>
          <select className="filter-select" value={filters.system_type || ''} onChange={e => setFilters(f => ({ ...f, system_type: (e.target.value as SystemType) || undefined, page: 1 }))}>
            <option value="">All</option>
            {SYSTEM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ProvisioningStatus) || undefined, page: 1 }))}>
            <option value="">All</option>
            {PROVISIONING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable<ProvisioningTaskResponse> data={tasks} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Employee</label>
                    <select className="form-select" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                      <option value="">Select employee</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">System Type</label>
                    <select className="form-select" value={form.system_type} onChange={e => setForm(f => ({ ...f, system_type: e.target.value as SystemType }))}>
                      {SYSTEM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}