import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({
    search: '',
    status: searchParams.get('status') || ''
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreateRequest | ClassUpdateRequest>({ name: '', subject: '', room: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: ClassListParams) => {
    setLoading(true);
    try {
      const res = await list_classes(params);
      setClasses(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', subject: '', room: '', description: '' });
    setModalOpen(true);
  };
  const openEdit = (item: ClassResponse) => {
    setEditItem(item);
    setForm({ name: item.name, subject: item.subject || '', room: item.room || '', description: item.description || '', status: item.status });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_class(editItem.id, form as ClassUpdateRequest);
        setClasses(classes.map((c) => (c.id === updated.id ? updated : c)));
        showToast('Class updated', 'success');
      } else {
        const created = await create_class(form as ClassCreateRequest);
        setClasses([...classes, created]);
        showToast('Class created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ClassResponse) => {
    if (!window.confirm(`Delete "${item.name}"? This will remove all students and attendance records.`)) return;
    try {
      await delete_class(item.id);
      setClasses(classes.filter((c) => c.id !== item.id));
      showToast('Class deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'subject', header: 'Subject', render: (v) => v || '—' },
    { key: 'room', header: 'Room', render: (v) => v || '—' },
    { key: 'student_count', header: 'Students' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Status</option>
          {CLASS_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>}
      <div className="card">
        <DataTable
          data={classes}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/classes/${row.id}`)}
        />
        {!loading && classes.length === 0 && (
          <div className="empty-state">
            <p>No classes yet.</p>
            <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Class' : 'Create Class'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input
                  className="form-input"
                  value={form.subject || ''}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Room</label>
                <input
                  className="form-input"
                  value={form.room || ''}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={(form as ClassUpdateRequest).status || editItem.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ClassUpdateRequest['status'] })}
                  >
                    {CLASS_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}