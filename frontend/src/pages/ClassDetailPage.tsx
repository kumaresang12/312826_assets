import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, list_class_enrollments, enroll_student_in_class, remove_student_from_class, update_class, list_students } from '../api-client';
import type { ClassResponse, ClassUpdate, EnrollmentResponse, StudentResponse } from '../types';
import { GRADE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [cls, setCls] = useState<ClassResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [form, setForm] = useState<ClassUpdate>({});
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    classInfo: true, enrolledStudents: true
  });
  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [classData, enrollmentData] = await Promise.all([
        get_class(id),
        list_class_enrollments(id)
      ]);
      setCls(classData);
      setEnrollments(enrollmentData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStudents = async () => {
    try {
      const data = await list_students({ enrollment_status: 'active', page_size: 100 });
      const enrolledIds = new Set(enrollments.map(e => e.student_id));
      setStudents(data.items.filter(s => !enrolledIds.has(s.id)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleSection = (key: string) => {
    setOpenSections(s => ({ ...s, [key]: !s[key] }));
  };
  const openEdit = () => {
    if (!cls) return;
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
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_class(id, form);
      setCls(updated);
      setShowEditModal(false);
      setToast('Class updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEnroll = () => {
    loadStudents();
    setSelectedStudentId('');
    setShowEnrollModal(true);
  };
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !selectedStudentId) return;
    try {
      await enroll_student_in_class(id, { student_id: selectedStudentId });
      setShowEnrollModal(false);
      setToast('Student enrolled successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveEnrollment = async (enrollmentId: string) => {
    if (!id || !window.confirm('Remove this student from the class?')) return;
    try {
      await remove_student_from_class(id, enrollmentId);
      setToast('Student removed from class');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'enrolled_at', header: 'Enrolled', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn-icon" onClick={() => handleRemoveEnrollment(row.id)}>🗑️</button>
    )}
  ];
  if (loading) {
    return <div className="detail-page"><div className="loading-spinner" /></div>;
  }
  if (!cls) {
    return (
      <div className="detail-page">
        <div className="empty-state">
          <div className="empty-state-title">Class not found</div>
          <button className="btn btn-primary" onClick={() => navigate('/classes')}>Back to Classes</button>
        </div>
      </div>
    );
  }
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-avatar">📚</div>
          <div>
            <h1 className="detail-name">{cls.class_name}</h1>
            <div className="detail-meta">
              {cls.subject} • Period {cls.period} • Room {cls.room_number}
            </div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => navigate(`/attendance?class_id=${cls.id}`)}>Take Attendance</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit Class</button>
        </div>
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('classInfo')}>
          <h3 className="collapsible-title">📋 Class Information</h3>
          <span className={`collapsible-icon ${openSections.classInfo ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.classInfo && (
          <div className="collapsible-content">
            <div className="info-grid">
              <div className="info-item"><span className="info-label">Teacher</span><span className="info-value">{cls.teacher_name || '-'}</span></div>
              <div className="info-item"><span className="info-label">Grade Level</span><span className="info-value">{cls.grade_level || '-'}</span></div>
              <div className="info-item"><span className="info-label">Capacity</span><span className="info-value">{cls.current_enrollment}/{cls.max_capacity}</span></div>
              <div className="info-item"><span className="info-label">Schedule</span><span className="info-value">{cls.schedule_days || '-'}</span></div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('enrolledStudents')}>
          <h3 className="collapsible-title">👨‍🎓 Enrolled Students ({enrollments.length})</h3>
          <span className={`collapsible-icon ${openSections.enrolledStudents ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.enrolledStudents && (
          <div className="collapsible-content">
            <div style={{ marginBottom: '16px' }}>
              <button className="btn btn-primary btn-sm" onClick={openEnroll}>+ Enroll Student</button>
            </div>
            <DataTable data={enrollments} columns={enrollmentColumns} emptyMessage="No students enrolled yet." />
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Class Name</label>
                    <input className="form-input" value={form.class_name || ''} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <input className="form-input" value={form.subject || ''} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Period</label>
                    <select className="form-input" value={form.period || 1} onChange={e => setForm(f => ({ ...f, period: Number(e.target.value) }))}>
                      {[1,2,3,4,5,6,7,8,9,10].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room Number</label>
                    <input className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Teacher Name</label>
                    <input className="form-input" value={form.teacher_name || ''} onChange={e => setForm(f => ({ ...f, teacher_name: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <select className="form-input" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as ClassUpdate['grade_level'] || null }))}>
                      <option value="">Select Grade</option>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Select Student</label>
                  <select className="form-input" required value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                    <option value="">Select a student...</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.student_number})</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Enroll</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}