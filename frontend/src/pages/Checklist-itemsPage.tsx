import { useState, useEffect } from 'react';
import { list_checklist_items, list_students, create_checklist_item, update_checklist_item, delete_checklist_item } from '../api-client';
import type { ChecklistItem, ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemListParams, Student, ChecklistStatus } from '../types';
import { CHECKLIST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ChecklistItemsPage() {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ChecklistStatus | ''>('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ChecklistItem | null>(null);
  const [form, setForm] = useState<ChecklistItemCreate>({ student_id: '', task_name: '', description: '', due_date: null, sort_order: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadStudents = async () => {
    try {
      const res = await list_students({ page_size: 100 });
      setStudents(res.items);
      if (res.items.length > 0 && !selectedStudentId) {
        setSelectedStudentId(res.items[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadItems = async () => {
    if (!selectedStudentId) return;
    setLoading(true);
    try {
      const params: ChecklistItemListParams = { student_id: selectedStudentId, page: page, page_size: 20 };
      if (statusFilter) params.status = statusFilter;
      const res = await list_checklist_items(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    loadItems();
  }, [selectedStudentId, statusFilter, page]);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_checklist_item({ ...form, student_id: selectedStudentId });
      showToast('Task created', 'success');
      setShowModal(false);
      setForm({ student_id: '', task_name: '', description: '', due_date: null, sort_order: 0 });
      loadItems();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      const updateData: ChecklistItemUpdate = {
        task_name: form.task_name,
        description: form.description,
        due_date: form.due_date,
        sort_order: form.sort_order
      };
      await update_checklist_item(editingItem.id, updateData);
      showToast('Task updated', 'success');
      setShowModal(false);
      setEditingItem(null);
      loadItems();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_checklist_item(id);
      showToast('Task deleted', 'success');
      loadItems();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusToggle = async (item: ChecklistItem) => {
    const nextStatus: ChecklistStatus = item.status === 'completed' ? 'not_started' : item.status === 'not_started' ? 'in_progress' : 'completed';
    try {
      await update_checklist_item(item.id, { status: nextStatus });
      loadItems();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditModal = (item: ChecklistItem) => {
    setEditingItem(item);
    setForm({
      student_id: item.student_id,
      task_name: item.task_name,
      description: item.description,
      due_date: item.due_date,
      sort_order: item.sort_order
    });
    setShowModal(true);
  };

  const columns: Column<ChecklistItem>[] = [
    {
      key: 'task_name',
      header: 'Task',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={row.status === 'completed'} onChange={() => handleStatusToggle(row)} />
          <span>{row.task_name}</span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: v => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span>
    },
    { key: 'due_date', header: 'Due Date', render: v => v ? String(v) : '—' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleDateString() : '—' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Checklist Items</h1>
        <button className="btn btn-primary" disabled={!selectedStudentId} onClick={() => { setEditingItem(null); setForm({ student_id: selectedStudentId, task_name: '', description: '', due_date: null, sort_order: 0 }); setShowModal(true); }}>
          + Add Task
        </button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={selectedStudentId} onChange={e => { setSelectedStudentId(e.target.value); setPage(1); }}>
          <option value="">Select Student</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value as ChecklistStatus | ''); setPage(1); }}>
          <option value="">All Statuses</option>
          {CHECKLIST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {!selectedStudentId ? (
          <div className="empty-state"><p>Please select a student to view their checklist.</p></div>
        ) : loading ? (
          <div className="loading">Loading tasks...</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyExtractor={i => i.id} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Task Name <span className="required">*</span></label>
                <input className="form-input" value={form.task_name} onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Sort Order</label>
                <input className="form-input" type="number" value={form.sort_order || 0} onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingItem ? handleUpdate : handleCreate} disabled={saving}>{saving ? 'Saving...' : (editingItem ? 'Update' : 'Create')}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}