import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, update_class, get_class_roster, create_enrollment, delete_enrollment } from '../api-client';
import type { ClassResponse, ClassUpdateRequest, RosterStudentResponse, EnrollmentCreateRequest } from '../types';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [roster, setRoster] = useState<RosterStudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editFormData, setEditFormData] = useState<ClassUpdateRequest>({});
  const [enrollFormData, setEnrollFormData] = useState<EnrollmentCreateRequest>({
    student_id: '',
    class_id: '',
    enrollment_date: new Date().toISOString().split('T')[0]
  });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [cls, rosterData] = await Promise.all([get_class(id), get_class_roster(id)]);
      setClassData(cls);
      setRoster(rosterData.students);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const openEditModal = () => {
    if (!classData) return;
    setEditFormData({
      class_name: classData.class_name,
      instructor_id: classData.instructor_id,
      schedule: classData.schedule,
      room: classData.room,
      max_capacity: classData.max_capacity,
      start_date: classData.start_date,
      end_date: classData.end_date
    });
    setShowEditModal(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_class(id, editFormData);
      setClassData(updated);
      setShowEditModal(false);
      setToast('Class updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await create_enrollment({ ...enrollFormData, class_id: id });
      setShowEnrollModal(false);
      setEnrollFormData({
        student_id: '',
        class_id: '',
        enrollment_date: new Date().toISOString().split('T')[0]
      });
      setToast('Student enrolled successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleDrop = async (enrollmentId: string) => {
    if (!window.confirm('Are you sure you want to drop this student from the class?')) return;
    try {
      await delete_enrollment(enrollmentId);
      setToast('Student dropped successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: '40px', width: '200px', marginBottom: 'var(--spacing-xl)' }}></div>
        <div className="card">
          <div className="skeleton" style={{ height: '300px' }}></div>
        </div>
      </div>
    );
  }
  if (error || !classData) {
    return (
      <div>
        <div className="breadcrumb">
          <a onClick={() => navigate('/classes')}>Classes</a>
          <span>/</span>
          <span>Error</span>
        </div>
        <div className="card">
          <p style={{ color: 'var(--color-error)' }}>{error || 'Class not found'}</p>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="breadcrumb">
        <a onClick={() => navigate('/classes')}>Classes</a>
        <span>/</span>
        <span>{classData.class_name}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
        <h1 className="page-title">{classData.class_name}</h1>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          <button onClick={() => navigate(-1)} className="secondary">Back</button>
          <button onClick={openEditModal} className="secondary">Edit</button>
          <button onClick={() => navigate(`/attendance?class_id=${id}&date=${new Date().toISOString().split('T')[0]}`)}>Record Attendance</button>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Class Information</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--spacing-lg)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Class Code</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{classData.class_code}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Term</div>
            <div>{classData.term}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Instructor</div>
            <div>{classData.instructor_name}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Schedule</div>
            <div>{classData.schedule || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Room</div>
            <div>{classData.room || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Capacity</div>
            <div>
              <span style={{ color: classData.enrolled_count >= classData.max_capacity ? 'var(--color-error)' : 'var(--color-text-primary)' }}>
                {classData.enrolled_count} / {classData.max_capacity}
              </span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Start Date</div>
            <div>{new Date(classData.start_date).toLocaleDateString()}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>End Date</div>
            <div>{new Date(classData.end_date).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
        <div className="card-header">
          <h2 className="card-title">Class Roster</h2>
          <button onClick={() => setShowEnrollModal(true)}>Enroll Student</button>
        </div>
        {roster.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No students enrolled</div>
            <p>Click "Enroll Student" to add students to this class.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Student ID</th>
                <th>Enrollment Date</th>
                <th>Attendance Rate</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((student) => (
                <tr key={student.enrollment_id}>
                  <td>
                    <a onClick={() => navigate(`/students/${student.student_id}`)} style={{ cursor: 'pointer' }}>
                      {student.student_name}
                    </a>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{student.student_id}</td>
                  <td>{new Date(student.enrollment_date).toLocaleDateString()}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: student.attendance_percentage >= 75 ? 'var(--color-success)' : 'var(--color-error)' }}>
                      {student.attendance_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td>
                    <button className="icon-button ghost danger" onClick={() => handleDrop(student.enrollment_id)}>
                      Drop
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="icon-button ghost" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Class Name</label>
                  <input type="text" value={editFormData.class_name || ''} onChange={(e) => setEditFormData({ ...editFormData, class_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Instructor ID</label>
                  <input type="text" value={editFormData.instructor_id || ''} onChange={(e) => setEditFormData({ ...editFormData, instructor_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Schedule</label>
                  <textarea value={editFormData.schedule || ''} onChange={(e) => setEditFormData({ ...editFormData, schedule: e.target.value })}></textarea>
                </div>
                <div className="form-group">
                  <label>Room</label>
                  <input type="text" value={editFormData.room || ''} onChange={(e) => setEditFormData({ ...editFormData, room: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Max Capacity</label>
                  <input type="number" min={1} value={editFormData.max_capacity || ''} onChange={(e) => setEditFormData({ ...editFormData, max_capacity: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="icon-button ghost" onClick={() => setShowEnrollModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Student ID *</label>
                  <input type="text" required value={enrollFormData.student_id} onChange={(e) => setEnrollFormData({ ...enrollFormData, student_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Enrollment Date *</label>
                  <input type="date" required value={enrollFormData.enrollment_date} onChange={(e) => setEnrollFormData({ ...enrollFormData, enrollment_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit">Enroll</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}