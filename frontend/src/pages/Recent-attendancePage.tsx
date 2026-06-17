import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class_section, list_class_section_students, update_class_section, list_teachers } from '../api-client';
import type { ClassSectionResponse, ClassSectionUpdate, StudentResponse, TeacherResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const CLASS_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];
const YEAR_OPTIONS = ['2023-24', '2024-25'];
export default function ClassSectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classSection, setClassSection] = useState<ClassSectionResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ClassSectionUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [csData, studentsData, teachersData] = await Promise.all([
          get_class_section(id),
          list_class_section_students(id),
          list_teachers({ page_size: 100 }),
        ]);
        setClassSection(csData);
        setStudents(studentsData.items);
        setTeachers(teachersData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!classSection) return;
    setForm({ class_name: classSection.class_name, section: classSection.section, academic_year: classSection.academic_year, strength: classSection.strength, room_number: classSection.room_number, teacher_id: classSection.teacher_id });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_class_section(id, form);
      setClassSection(updated);
      showToast('success', 'Class section updated');
      setModalOpen(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSaving(false); }
  };
  const studentColumns: Column<StudentResponse>[] = [
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'pill-success' : 'pill-gray'}`}>{String(v)}</span> },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!classSection) return <div className="empty-state"><p>Class section not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Class {classSection.class_name} - {classSection.section}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => navigate(`/attendance?class_section_id=${classSection.id}`)}>Mark Attendance</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Class</span>
              <span className="detail-value">{classSection.class_name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Section</span>
              <span className="detail-value">{classSection.section}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Academic Year</span>
              <span className="detail-value">{classSection.academic_year}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Strength</span>
              <span className="detail-value">{classSection.strength}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Room Number</span>
              <span className="detail-value">{classSection.room_number || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Teacher</span>
              <span className="detail-value">{classSection.teacher_name || '-'}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <h3 style={{ marginBottom: '1rem' }}>Student Roster ({students.length} students)</h3>
          <DataTable data={students} columns={studentColumns} keyField="id" emptyMessage="No students in this class section." />
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class Section</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select className="form-select" value={form.class_name || ''} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))}>
                  {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select className="form-select" value={form.section || ''} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                  {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <select className="form-select" value={form.academic_year || ''} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))}>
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