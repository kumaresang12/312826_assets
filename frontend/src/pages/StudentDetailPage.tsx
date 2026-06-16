import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, get_attendance_summary } from '../api-client';
import { STUDENT_STATUS_OPTIONS } from '../types';
import type { StudentResponse, StudentUpdateRequest } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<StudentUpdateRequest>({});
  const [attendanceSummary, setAttendanceSummary] = useState<any[]>([]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_student(id);
      setStudent(data);
      const summary = await get_attendance_summary('class', undefined, id);
      setAttendanceSummary(summary.summary);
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
    if (!student) return;
    setEditFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      middle_name: student.middle_name,
      email: student.email,
      phone: student.phone,
      address: student.address,
      city: student.city,
      state: student.state,
      zip_code: student.zip_code,
      program: student.program,
      status: student.status,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship,
      custom_fields: student.custom_fields
    });
    setShowEditModal(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_student(id, editFormData);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Student updated successfully');
      setTimeout(() => setToast(null), 3000);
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
  if (error || !student) {
    return (
      <div>
        <div className="breadcrumb">
          <a onClick={() => navigate('/students')}>Students</a>
          <span>/</span>
          <span>Error</span>
        </div>
        <div className="card">
          <p style={{ color: 'var(--color-error)' }}>{error || 'Student not found'}</p>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="breadcrumb">
        <a onClick={() => navigate('/students')}>Students</a>
        <span>/</span>
        <span>{student.first_name} {student.last_name}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
        <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          <button onClick={() => navigate(-1)} className="secondary">Back</button>
          <button onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Information</h2>
          <span className={`pill ${student.status}`}>{student.status}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--spacing-lg)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Student ID</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{student.student_id}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Email</div>
            <div>{student.email}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Phone</div>
            <div>{student.phone || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Date of Birth</div>
            <div>{new Date(student.date_of_birth).toLocaleDateString()}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Program</div>
            <div>{student.program}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Enrollment Date</div>
            <div>{new Date(student.enrollment_date).toLocaleDateString()}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Address</div>
            <div>{student.address || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>City</div>
            <div>{student.city || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>State</div>
            <div>{student.state || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>ZIP Code</div>
            <div>{student.zip_code || 'N/A'}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
        <div className="card-header">
          <h2 className="card-title">Emergency Contact</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--spacing-lg)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Name</div>
            <div>{student.emergency_contact_name || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Phone</div>
            <div>{student.emergency_contact_phone || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Relationship</div>
            <div>{student.emergency_contact_relationship || 'N/A'}</div>
          </div>
        </div>
      </div>
      {attendanceSummary.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
          <div className="card-header">
            <h2 className="card-title">Attendance Summary</h2>
          </div>
          <table>
            <thead>
              <tr>
                <th>Class</th>
                <th>Total Sessions</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Late</th>
                <th>Attendance Rate</th>
              </tr>
            </thead>
            <tbody>
              {attendanceSummary.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.name}</td>
                  <td>{item.total_sessions}</td>
                  <td>{item.present_count}</td>
                  <td>{item.absent_count}</td>
                  <td>{item.late_count}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: item.attendance_percentage >= 75 ? 'var(--color-success)' : 'var(--color-error)' }}>
                      {item.attendance_percentage.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="icon-button ghost" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>First Name</label>
                    <input type="text" value={editFormData.first_name || ''} onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Last Name</label>
                    <input type="text" value={editFormData.last_name || ''} onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="tel" value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Program</label>
                  <input type="text" value={editFormData.program || ''} onChange={(e) => setEditFormData({ ...editFormData, program: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={editFormData.status || student.status} onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as any })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}