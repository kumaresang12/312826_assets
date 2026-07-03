import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student, get_student_progress, update_student } from '../api-client'
import type { Student, StudentProgress, StudentUpdate } from '../types'
import { STATUS_OPTIONS } from '../types'

export default function ProgressPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const loadData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [studentData, progressData] = await Promise.all([
        get_student(id),
        get_student_progress(id)
      ]);
      setStudent(studentData);
      setProgress(progressData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!editingStudent) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: StudentUpdate = {
      first_name: formData.get('first_name') as string,
      last_name: formData.get('last_name') as string,
      phone: formData.get('phone') as string || null,
      date_of_birth: formData.get('date_of_birth') as string || null,
      address: formData.get('address') as string || null,
      status: formData.get('status') as 'admitted' | 'enrolled' | 'completed' | 'withdrawn',
      admission_offer_accepted: formData.get('admission_offer_accepted') === 'on',
      deposit_paid: formData.get('deposit_paid') === 'on'
    };
    
    try {
      const updated = await update_student(editingStudent.id, data);
      setEditingStudent(null);
      setStudent(updated);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading student details...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <h2>Error</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }

  if (!student || !progress) return null;

  return (
    <div>
      <div className="page-header">
        <button className="btn btn-outline" onClick={() => navigate('/students')}>
          ← Back to Students
        </button>
        <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        <p className="page-subtitle">Student #{student.student_number}</p>
        <button className="btn btn-primary" onClick={() => setEditingStudent(student)}>
          Edit Student
        </button>
      </div>

      <div className="card">
        <h3>Student Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div>
            <strong>Name:</strong> {student.first_name} {student.last_name}
          </div>
          <div>
            <strong>Email:</strong> {student.email}
          </div>
          <div>
            <strong>Phone:</strong> {student.phone || 'Not provided'}
          </div>
          <div>
            <strong>Status:</strong> <span className={`status-pill status-${student.status}`}>{student.status}</span>
          </div>
          <div>
            <strong>Population:</strong> {student.population}
          </div>
          <div>
            <strong>Date of Birth:</strong> {student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : 'Not provided'}
          </div>
          <div>
            <strong>Admission Accepted:</strong> {student.admission_offer_accepted ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Deposit Paid:</strong> {student.deposit_paid ? 'Yes' : 'No'}
          </div>
        </div>
        {student.address && (
          <div style={{ marginTop: '1rem' }}>
            <strong>Address:</strong> {student.address}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Onboarding Progress</h3>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progress.completion_percentage}%` }}
          ></div>
        </div>
        <p>{progress.completion_percentage}% Complete</p>

        <div className="task-list">
          {progress.tasks.map((task, index) => (
            <div key={index} className="task-item">
              <div className={`task-status ${task.status}`}></div>
              <div style={{ flex: 1 }}>
                <div><strong>{task.task_name}</strong></div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Status: {task.status}
                  {task.due_date && ` • Due: ${new Date(task.due_date).toLocaleDateString()}`}
                  {task.completed_at && ` • Completed: ${new Date(task.completed_at).toLocaleDateString()}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingStudent && (
        <div className="modal-overlay" onClick={() => setEditingStudent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Student</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" name="first_name" className="form-input" defaultValue={editingStudent.first_name} required />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" name="last_name" className="form-input" defaultValue={editingStudent.last_name} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editingStudent.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" name="phone" className="form-input" defaultValue={editingStudent.phone || ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" name="date_of_birth" className="form-input" defaultValue={editingStudent.date_of_birth || ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea name="address" className="form-textarea" defaultValue={editingStudent.address || ''}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select name="status" className="form-select" defaultValue={editingStudent.status}>
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-item">
                  <input type="checkbox" name="admission_offer_accepted" defaultChecked={editingStudent.admission_offer_accepted} />
                  Admission Offer Accepted
                </label>
              </div>
              <div className="form-group">
                <label className="checkbox-item">
                  <input type="checkbox" name="deposit_paid" defaultChecked={editingStudent.deposit_paid} />
                  Deposit Paid
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditingStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}