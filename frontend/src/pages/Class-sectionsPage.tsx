import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_class_sections, list_teachers, create_class_section, update_class_section, delete_class_section } from '../api-client';
import type { ClassSectionResponse, ClassSectionCreate, ClassSectionUpdate, ClassSectionListParams, TeacherResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const CLASS_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];
const YEAR_OPTIONS = ['2023-24', '2024-25'];
export default function ClassSectionsPage() {
  const navigate = useNavigate();
  const [sections, setSections] = useState<ClassSectionResponse[]>([]);
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassSectionListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ClassSectionResponse | null>(null);
  const [form, setForm] = useState<ClassSectionCreate>({ class_name: '1', section: 'A', academic_year: '2024-25' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const loadData = async (params: ClassSectionListParams) => {
    setLoading(true);
    try {
      const [secRes, teachRes] = await Promise.all([list_class_sections(params), list_teachers({ page_size: 100 })]);
      setSections(secRes.items);
      setTotal(secRes.total);
      setTotalPages(secRes.total_pages);
      setTeachers(teachRes.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ class_name: '1', section: 'A', academic_year: '2024-25', strength: 0 });
    setModalOpen(true);
  };
  const openEdit = (item: ClassSectionResponse) => {
    setEditItem(item);
    setForm({ class_name: item.class_name, section: item.section, academic_year: item.academic_year, strength: item.strength, room_number: item.room_number, teacher_id: item.teacher_id });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.class_name || !form.section || !form.academic_year) { showToast('error', 'Class, Section and Year are required'); return; }
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_class_section(editItem.id, form as ClassSectionUpdate);
        setSections(s => s.map(sec => sec.id === updated.id ? updated : sec));
        showToast('success', 'Class section updated');
      } else {
        const created = await create_class_section(form);
        setSections(s => [created, ...s]);
        showToast('success', 'Class section created');
      }
      setModalOpen(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class section?')) return;
    try {
      await delete_class_section(id);
      setSections(s => s.filter(sec => sec.id !== id));
      showToast('success', 'Class section deleted');
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const columns: Column<ClassSectionResponse>[] = [
    { key: 'class_name', header: 'Class' },
    { key: 'section', header: 'Section' },
    { key: 'strength', header: 'Strength' },
    { key: 'room_number', header: 'Room', render: v => String(v || '-') },
    { key: 'teacher_name', header: 'Teacher', render: v => String(v || '-') },
    { key: 'academic_year', header: 'Academic Year' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn view" onClick={() => navigate(`/class-sections/${row.id}`)} title="View">👁️</button>
        <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Class Sections</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class Section</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Class</label>
          <select className="form-select" value={filters.class_name || ''} onChange={e => setFilters(f => ({ ...f, class_name: e.target.value, page: 1 }))}>
            <option value="">All Classes</option>
            {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Section</label>
          <select className="form-select" value={filters.section || ''} onChange={e => setFilters(f => ({ ...f, section: e.target.value, page: 1 }))}>
            <option value="">All Sections</option>
            {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Academic Year</label>
          <select className="form-select" value={filters.academic_year || ''} onChange={e => setFilters(f => ({ ...f, academic_year: e.target.value, page: 1 }))}>
            <option value="">All Years</option>
            {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Teacher</label>
          <select className="form-select" value={filters.teacher_id || ''} onChange={e => setFilters(f => ({ ...f, teacher_id: e.target.value, page: 1 }))}>
            <option value="">All Teachers</option>
            {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <DataTable data={sections} columns={columns} keyField="id" loading={loading} emptyMessage="No class sections found." />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Class Section' : 'Add Class Section'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select className="form-select" value={form.class_name} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))}>
                  {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select className="form-select" value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                  {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <select className="form-select" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))}>
                  {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Strength</label>
                <input className="form-input" type="number" value={form.strength || 0} onChange={e => setForm(f => ({ ...f, strength: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Room Number</label>
                <input className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Teacher</label>
                <select className="form-select" value={form.teacher_id || ''} onChange={e => setForm(f => ({ ...f, teacher_id: e.target.value || null }))}>
                  <option value="">Select Teacher</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}