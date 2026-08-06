import { useState, useEffect } from 'react';
import { list_orientation_tasks, list_workers, create_orientation_task, update_orientation_task, delete_orientation_task } from '../api-client';
import type { OrientationTask, OrientationTaskCreate, OrientationTaskUpdate, OrientationTaskListParams, Worker } from '../types';
import { ORIENTATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'Scheduled': return 'pill-blue';
    case 'Completed': return 'pill-green';
    case 'Missed': return 'pill-orange';
    case 'Cancelled': return 'pill-gray';
    default: return 'pill-gray';
  }
}
export default function OrientationTasksPage() {
  const [tasks, setTasks] = useState<OrientationTask[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OrientationTaskListParams>({
    worker_id: undefined,
    status: undefined,
    scheduled_from: undefined,
    scheduled_to: undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState<OrientationTask | null>(null);
  const [form, setForm] = useState<OrientationTaskCreate>({ worker_id: '', task_name: '', scheduled_date: '', scheduled_time: '' });
  const [editForm, setEditForm] = useState<OrientationTaskUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [tasksRes, workersRes] = await Promise.all([
        list_orientation_tasks(filters),
        list_workers({ page_size: 100 })
      ]);
      setTasks(tasksRes.items);
      setTotal(tasksRes.total);
      setPage(tasksRes.page);
      setTotalPages(tasksRes.total_pages);
      setWorkers(workersRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditTask(null);
    setForm({ worker_id: '', task_name: '', scheduled_date: '', scheduled_time: '', description: '', location: '', notes: '' });
    setModalOpen(true);
  };
  const openEditModal = (task: OrientationTask) => {
    setEditTask(task);
    setEditForm({
      task_name: task.task_name,
      description: task.description,
      scheduled_date: task.scheduled_date,
      scheduled_time: task.scheduled_time,
      location: task.location,
      status: task.status,
      notes: task.notes
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTask) {
        await update_orientation_task(editTask.id, editForm);
        setToast('Task updated');
      } else {
        await create_orientation_task(form);
        setToast('Task created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: OrientationTask) => {
    if (!window.confirm(`Delete ${task.task_name}?`)) return;
    try {
      await delete_orientation_task(task.id);
      setToast('Task deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: OrientationTask, newStatus: string) => {
    try {
      await update_orientation_task(task.id, { status: newStatus as OrientationTask['status'] });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<OrientationTask>[] = [
    { key: 'worker_name', header: 'Worker' },
    { key: 'task_name', header: 'Task' },
    { key: 'scheduled_date', header: 'Date' },
    { key: 'scheduled_time', header: 'Time' },
    { key: 'location', header: 'Location', render: v => String(v || '-') },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {ORIENTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orientation Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <select className="form-select" value={filters.worker_id || ''} onChange={e => setFilters(f => ({ ...f, worker_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Workers</option>
          {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as OrientationTaskListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ORIENTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="form-input" placeholder="From" value={filters.scheduled_from || ''} onChange={e => setFilters(f => ({ ...f, scheduled_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="form-input" placeholder="To" value={filters.scheduled_to || ''} onChange={e => setFilters(f => ({ ...f, scheduled_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading tasks...</div> : (
          <>
            <DataTable<OrientationTask> data={tasks} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {tasks.length} of {total} tasks</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editTask ? 'Edit Task' : 'Add Task'}</h2><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              {!editTask && (
                <div className="form-group"><label className="form-label required">Worker</label>
                  <select className="form-select-full" value={form.worker_id} onChange={e => setForm(f => ({ ...f, worker_id: e.target.value }))}>
                    <option value="">Select worker...</option>
                    {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label required">Task Name</label>
                <input className="form-input-full" value={editTask ? editForm.task_name || '' : form.task_name} onChange={e => editTask ? setEditForm(f => ({ ...f, task_name: e.target.value })) : setForm(f => ({ ...f, task_name: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label">Description</label>
                <textarea className="form-textarea" value={editTask ? editForm.description || '' : form.description || ''} onChange={e => editTask ? setEditForm(f => ({ ...f, description: e.target.value })) : setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label required">Scheduled Date</label>
                <input type="date" className="form-input-full" value={editTask ? editForm.scheduled_date || '' : form.scheduled_date} onChange={e => editTask ? setEditForm(f => ({ ...f, scheduled_date: e.target.value })) : setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label required">Scheduled Time</label>
                <input type="time" className="form-input-full" value={editTask ? editForm.scheduled_time || '' : form.scheduled_time} onChange={e => editTask ? setEditForm(f => ({ ...f, scheduled_time: e.target.value })) : setForm(f => ({ ...f, scheduled_time: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label">Location</label>
                <input className="form-input-full" value={editTask ? editForm.location || '' : form.location || ''} onChange={e => editTask ? setEditForm(f => ({ ...f, location: e.target.value })) : setForm(f => ({ ...f, location: e.target.value }))} />
              </div>
              {editTask && (
                <div className="form-group"><label className="form-label">Status</label>
                  <select className="form-select-full" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as OrientationTaskUpdate['status'] }))}>
                    {ORIENTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editTask ? editForm.notes || '' : form.notes || ''} onChange={e => editTask ? setEditForm(f => ({ ...f, notes: e.target.value })) : setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}