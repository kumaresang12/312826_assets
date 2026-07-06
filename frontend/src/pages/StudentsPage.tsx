import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_student, update_student } from '../api-client';
import type { StudentResponse, StudentUpdateRequest } from '../types';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const studentId = localStorage.getItem('student_id');
    if (!studentId) {
      navigate('/login');
      return;
    }
    loadStudent(studentId);
  }, [navigate]);

  const loadStudent = async (id: string) => {
    try {
      const data = await get_student(id);
      setStudent(data);
      setEditForm({
        first_name: data.first_name,
        last_name: data.last_name,
        phone: data.phone,
        date_of_birth: data.date_of_birth
      });
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditProfile = () => {
    setShowEditModal(true);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    setUpdating(true);
    try {
      const updated = await update_student(student.id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Profile updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleCourseClick = () => {
    if (student?.enrolled_course) {
      navigate(`/courses/${student.enrolled_course.id}`);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        Loading your profile...
      </div>
    );
  }

  if (!student) {
    return (
      <div className="empty-state">
        Unable to load profile. Please try logging in again.
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back, {student.first_name}!</p>
      </div>

      <div className="grid grid-2 gap-4">
        <div className="card">
          <div className="card-header">
            <div className="flex justify-between items-center">
              <h2 className="card-title">Profile Information</h2>
              <button className="btn btn-outline btn-sm" onClick={handleEditProfile}>
                Edit Profile
              </button>
            </div>
          </div>
          <div className="card-content">
            <div className="grid gap-4">
              <div>
                <label className="form-label">Name</label>
                <p>{student.first_name} {student.last_name}</p>
              </div>
              <div>
                <label className="form-label">Email</label>
                <p>{student.email}</p>
                <span className={`badge ${student.email_verified ? 'badge-green' : 'badge-red'}`}>
                  {student.email_verified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
              <div>
                <label className="form-label">Phone</label>
                <p>{student.phone || 'Not provided'}</p>
              </div>
              <div>
                <label className="form-label">Date of Birth</label>
                <p>{new Date(student.date_of_birth).toLocaleDateString()}</p>
              </div>
              <div>
                <label className="form-label">Member Since</label>
                <p>{new Date(student.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Enrolled Course</h2>
          </div>
          <div className="card-content">
            {student.enrolled_course ? (
              <div className="course-card" onClick={handleCourseClick}>
                <h3>{student.enrolled_course.title}</h3>
                <div className="flex gap-2 mb-4">
                  <span className={`badge badge-${student.enrolled_course.category === 'technology' ? 'purple' : student.enrolled_course.category === 'business' ? 'blue' : student.enrolled_course.category === 'design' ? 'pink' : 'green'}`}>
                    {student.enrolled_course.category}
                  </span>
                  <span className={`badge badge-${student.enrolled_course.level === 'beginner' ? 'green' : student.enrolled_course.level === 'intermediate' ? 'orange' : 'red'}`}>
                    {student.enrolled_course.level}
                  </span>
                  <span className={`badge badge-${student.enrolled_course.status === 'active' ? 'green' : student.enrolled_course.status === 'upcoming' ? 'blue' : 'gray'}`}>
                    {student.enrolled_course.status}
                  </span>
                </div>
                <p className="text-sm mb-4">{student.enrolled_course.description}</p>
                <div className="flex justify-between text-sm">
                  <span>Duration: {student.enrolled_course.duration_weeks} weeks</span>
                  <span>Price: ${student.enrolled_course.price}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Start: {new Date(student.enrolled_course.start_date).toLocaleDateString()}</span>
                  {student.enrolled_course.end_date && (
                    <span>End: {new Date(student.enrolled_course.end_date).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="mb-4">You are not enrolled in any course yet.</p>
                <button className="btn btn-primary" onClick={() => navigate('/courses')}>
                  Browse Courses
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpdateSubmit}>
                <div className="grid grid-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button 
                    type="button" 
                    className="btn btn-outline"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={updating}
                  >
                    {updating ? 'Updating...' : 'Update Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}