import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student, update_student_status } from '../api-client';
import type { StudentResponse, StudentUpdateRequest, StudentStatusUpdateRequest, Status } from '../types';
import { STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [statusForm, setStatusForm] = useState<StudentStatusUpdateRequest>({ status: 'pending', status_reason: '' });
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_student(id);
        setStudent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const openEditModal = () => {
    if (!student) return;
    setEditForm({ name: student.name, email: student.email, phone: student.phone, date_of_birth: student.date_of_birth, notes: student.notes || '' });
    setEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setEditSubmitting(true);
    try {
      const updated = await update_student(student.id, editForm);
      setStudent(updated);
      setEditModal(false);
      showToast('success', 'Student updated successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setEditSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!student || !window.confirm(`Are you sure you want to delete ${student.name}?`)) return;
    try {
      await delete_student(student.id);
      navigate('/students');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openStatusModal = () => {
    if (!student) return;
    setStatusForm({ status: student.status, status_reason: student.status_reason || '' });
    setStatusModal(true);
  };
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setStatusSubmitting(true);
    try {
      const updated = await update_student_status(student.id, statusForm);
      setStudent(updated);
      setStatusModal(false);
      showToast('success', 'Status updated successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setStatusSubmitting(false);
    }
  };
  if (loading) {
    return (
      <div>
        <div className="page-header"><div className="skeleton skeleton-text" style={{ width: '200px', height: '2rem' }} /></div>
        <div className="card"><div className="skeleton skeleton-card" /></div>
      </div>
    );
  }
  if (error || !student) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Student Not Found</h1>
        </div>
        <div className="card empty-state">
          <p>{error || 'The requested student could not be found.'}</p>
          <button className="btn btn-primary" onClick={() => navigate('/students')}>Back to Students</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">{student.name}</h1>
          <p className="page-subtitle"><span className="student-number">{student.student_number}</span></p>
        </div>
        <span className={`status-pill ${student.status}`}>{student.status}</span>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Student Number</div>
            <div className="detail-value mono">{student.student_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Full Name</div>
            <div className="detail-value">{student.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{student.phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{formatDate(student.date_of_birth)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Age</div>
            <div className="detail-value">{student.age} years</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Registration Status</div>
            <div className="detail-value"><span className={`status-pill ${student.status}`}>{student.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Registered At</div>
            <div className="detail-value">{formatDateTime(student.created_at)}</div>
          </div>
          {student.status_reason && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Status Reason</div>
              <div className="detail-value">{student.status_reason}</div>
            </div>
          )}
          {student.notes && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{student.notes}</div>
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Last Updated</div>
            <div className="detail-value">{formatDateTime(student.updated_at)}</div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={openStatusModal}>Change Status</button>
          <button className="btn btn-danger" onClick={handleDelete}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Student</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-required">Name</label>
                  <input type="text" value={editForm.name || ''} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Email</label>
                  <input type="email" value={editForm.email || ''} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Phone</label>
                  <input type="tel" value={editForm.phone || ''} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Date of Birth</label>
                  <input type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm(p => ({ ...p, date_of_birth: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={editSubmitting}>{editSubmitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {statusModal && (
        <div className="modal-overlay" onClick={() => setStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Status</h2>
              <button className="btn btn-icon" onClick={() => setStatusModal(false)}>×</button>
            </div>
            <form onSubmit={handleStatusSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-required">Status</label>
                  <select value={statusForm.status} onChange={e => setStatusForm(p => ({ ...p, status: e.target.value as Status }))} required>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Reason</label>
                  <textarea value={statusForm.status_reason || ''} onChange={e => setStatusForm(p => ({ ...p, status_reason: e.target.value }))} placeholder="Optional reason for status change" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setStatusModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={statusSubmitting}>{statusSubmitting ? 'Updating...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}