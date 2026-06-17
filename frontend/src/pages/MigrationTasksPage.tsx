import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_applications } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ApplicationResponse, TaskStatus } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';

const statusColors: Record<TaskStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-yellow',
  failed: 'pill-red'
};

export default function MigrationTasksPage() {
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({ page: 1, page_size: 20 });
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '',
    description: '',
    application_id: '',
    assigned_to: '',
    due_date: null
  });
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApplications(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadApps();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(filters);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleAssignedToChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, assigned_to: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    try {
      await create_migration_task(form);
      setToast('Task created successfully');
      setModalOpen(false);
      setForm({ title: '', description: '', application_id: '', assigned_to: '', due_date: null });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_migration_task(editItem.id, editForm);
      setToast('Task updated successfully');
      setEditItem(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (task: MigrationTaskResponse, newStatus: TaskStatus) => {
    try {
      await update_migration_task(task.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (task: MigrationTaskResponse) => {
    setEditItem(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      assigned_to: task.assigned_to || '',
      status: task.status,
      due_date: task.due_date
    });
  };

  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'assigned_to', header: 'Assigned To', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as TaskStatus]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-options">
            {TASK_STATUS_OPTIONS.map(s => (
              <button key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>
        {v || '-'}
        {row.is_overdue && <span className="overdue-badge">Overdue</span>}
      </span>
    )},
    { key: 'is_overdue', header: '', render: () => null }
  ];

  const displayColumns = columns.filter(c => c.key !== 'is_overdue');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.application_id || ''}
          onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Assigned to..."
          defaultValue={filters.assigned_to}
          onChange={e => handleAssignedToChange(e.target.value)}
        />
      </div>
      <DataTable
        data={tasks}
        columns={displayColumns}
        loading={loading}
        emptyMessage="No tasks found"
        actions={(row) => (
          <>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {tasks.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Task</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-control" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })}>
                  <option value="">Select Application</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-control" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-control" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-control" value={editForm.assigned_to || ''} onChange={e => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editForm.status || 'pending'} onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-control" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}