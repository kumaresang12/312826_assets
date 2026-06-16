import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams } from '../types';
import { GRADE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreate>({
    class_name: '', subject: '', period: 1, room_number: '', max_capacity: 30
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_classes({ ...filters, page, page_size: 20 });
      setClasses(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(timer);
  };
  const handleFilter = (key: keyof ClassListParams, value: string | number) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };
  const openCreate = () => {
    setEditingClass(null);
    setForm({ class_name: '', subject: '', period: 1, room_number: '', max_capacity: 30 });
    setShowModal(true);
  };
  const openEdit = (cls: ClassResponse) => {
    setEditingClass(cls);
    setForm({
      class_name: cls.class_name,
      subject: cls.subject,
      period: cls.period,
      room_number: cls.room_number,
      teacher_name: cls.teacher_name,
      grade_level: cls.grade_level,
      max_capacity: cls.max_capacity,
      schedule_days: cls.schedule_days || undefined
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClass) {
        await update_class(editingClass.id, form as ClassUpdate);
        setToast('Class updated successfully');
      } else {
        await create_class(form);
        setToast('Class created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;
    try {
      await delete_class(id);
      setToast('Class deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'class_name', header: 'Class Name' },
    { key: 'subject', header: 'Subject' },
    { key: 'period', header: 'Period' },
    { key: 'room_number', header: 'Room' },
    { key: 'teacher_name', header: 'Teacher', render: v => v || '-' },
    { key: 'current_enrollment', header: 'Enrolled', render: (v, row) => `${v}/${row.max_capacity}` },
    { key: 'schedule_days', header: 'Schedule', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }}>View</button>
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/attendance?class_id=${row.id}`); }}>Attendance</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">{total} classes total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Class name..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Subject</label>
          <input type="text" className="input" placeholder="Filter by subject..." onChange={e => handleFilter('subject', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Period</label>
          <select className="input" onChange={e => handleFilter('period', e.target.value ? Number(e.target.value) : '')}>
            <option value="">All Periods</option>
            {[1,2,3,4,5,6,7,8,9,10].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select className="input" onChange={e => handleFilter('grade_level', e.target.value)}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={classes} columns={columns} loading={loading} emptyMessage="No classes found. Add your first class." />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClass ? 'Edit Class' : 'Add New Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Class Name</label>
                    <input className="form-input" required value={form.class_name} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Subject</label>
                    <input className="form-input" required value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Period</label>
                    <select className="form-input" required value={form.period} onChange={e => setForm(f => ({ ...f, period: Number(e.target.value) }))}>
                      {[1,2,3,4,5,6,7,8,9,10].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Room Number</label>
                    <input className="form-input" required value={form.room_number} onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Teacher Name</label>
                    <input className="form-input" value={form.teacher_name || ''} onChange={e => setForm(f => ({ ...f, teacher_name: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <select className="form-input" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as ClassCreate['grade_level'] || null }))}>
                      <option value="">Select Grade</option>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Max Capacity</label>
                    <input className="form-input" type="number" min="1" max="50" value={form.max_capacity || 30} onChange={e => setForm(f => ({ ...f, max_capacity: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Schedule Days</label>
                    <input className="form-input" placeholder="e.g. MWF, TTh, Daily" value={form.schedule_days || ''} onChange={e => setForm(f => ({ ...f, schedule_days: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingClass ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}