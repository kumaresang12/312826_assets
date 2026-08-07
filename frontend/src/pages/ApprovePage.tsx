import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, approve_student, reject_student, override_validation, list_programs, list_enrollment_terms } from '../api-client';
import type { StudentDetailResponse, StudentUpdateRequest, ApprovalRequest, RejectionRequest, ValidationOverrideRequest, ValidationResponse, ProgramResponse, EnrollmentTermResponse } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentDetailResponse | null>(null);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [terms, setTerms] = useState<EnrollmentTermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [selectedValidation, setSelectedValidation] = useState<ValidationResponse | null>(null);
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [approveForm, setApproveForm] = useState<ApprovalRequest>({ approved_by: '' });
  const [rejectForm, setRejectForm] = useState<RejectionRequest>({ rejected_by: '', reason: '' });
  const [overrideForm, setOverrideForm] = useState<ValidationOverrideRequest>({ overridden_by: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [s, p, t] = await Promise.all([
          get_student(id),
          list_programs({ page_size: 100 }),
          list_enrollment_terms({ page_size: 100 })
        ]);
        setStudent(s);
        setPrograms(p.items);
        setTerms(t.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEdit = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      date_of_birth: student.date_of_birth,
      phone: student.phone,
      citizenship_status: student.citizenship_status,
      program_id: student.program_id,
      enrollment_term_id: student.enrollment_term_id
    });
    setShowEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_student(id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Student updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await approve_student(id, approveForm);
      setStudent(updated);
      setShowApproveModal(false);
      setApproveForm({ approved_by: '' });
      setToast('Student approved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await reject_student(id, rejectForm);
      setStudent(updated);
      setShowRejectModal(false);
      setRejectForm({ rejected_by: '', reason: '' });
      setToast('Student rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleOverride = async () => {
    if (!id || !selectedValidation) return;
    setSubmitting(true);
    try {
      await override_validation(id, selectedValidation.id, overrideForm);
      const updated = await get_student(id);
      setStudent(updated);
      setShowOverrideModal(false);
      setSelectedValidation(null);
      setOverrideForm({ overridden_by: '', reason: '' });
      setToast('Validation overridden');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'APPROVED': return 'pill pill-approved';
      case 'REJECTED': return 'pill pill-rejected';
      case 'EXPORTED': return 'pill pill-exported';
      case 'FAILED': return 'pill pill-failed';
      case 'PASSED': return 'pill pill-passed';
      case 'OVERRIDDEN': return 'pill pill-overridden';
      default: return 'pill';
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!student) return <div className="error-message">Student not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          {student.status === 'PENDING' && (
            <>
              <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>
              <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>
            </>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Student ID</div>
              <div className="detail-value">{student.student_id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{student.first_name} {student.last_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{student.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{student.date_of_birth}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{student.phone || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Citizenship Status</div>
              <div className="detail-value">{student.citizenship_status}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={statusPillClass(student.status)}>{student.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Program</div>
              <div className="detail-value">{student.program_name} ({student.program_code})</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Enrollment Term</div>
              <div className="detail-value">{student.enrollment_term_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Upload Batch</div>
              <div className="detail-value">{student.upload_batch_filename}</div>
            </div>
          </div>
          {student.approved_by && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: '#d1fae5', borderRadius: 'var(--radius)' }}>
              <strong>Approved by:</strong> {student.approved_by} at {new Date(student.approved_at!).toLocaleString()}
              {student.approval_notes && <div style={{ marginTop: '0.5rem' }}><strong>Notes:</strong> {student.approval_notes}</div>}
            </div>
          )}
          {student.rejected_by && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: '#fee2e2', borderRadius: 'var(--radius)' }}>
              <strong>Rejected by:</strong> {student.rejected_by} at {new Date(student.rejected_at!).toLocaleString()}
              <div style={{ marginTop: '0.5rem' }}><strong>Reason:</strong> {student.rejection_reason}</div>
            </div>
          )}
        </div>
      </div>
      <h2 className="section-title">Validations</h2>
      <div className="card">
        <div className="card-body">
          {student.validations.length === 0 ? (
            <div className="empty-state">No validations</div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Rule Code</th>
                    <th>Checkpoint</th>
                    <th>Status</th>
                    <th>Error Message</th>
                    <th>Field</th>
                    <th>Overridable</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {student.validations.map(v => (
                    <tr key={v.id}>
                      <td>{v.rule_code}</td>
                      <td>{v.checkpoint}</td>
                      <td><span className={statusPillClass(v.status)}>{v.status}</span></td>
                      <td>{v.error_message || '-'}</td>
                      <td>{v.field_name || '-'}</td>
                      <td>{v.is_overridable ? 'Yes' : 'No'}</td>
                      <td>
                        {v.is_overridable && v.status === 'FAILED' && (
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => { setSelectedValidation(v); setShowOverrideModal(true); }}
                          >
                            Override
                          </button>
                        )}
                        {v.status === 'OVERRIDDEN' && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            By {v.overridden_by}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth <span className="required">*</span></label>
                <input type="date" className="form-input" value={editForm.date_of_birth || ''} onChange={e => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Citizenship Status <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.citizenship_status || ''} onChange={e => setEditForm({ ...editForm, citizenship_status: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Program <span className="required">*</span></label>
                <select className="form-select" value={editForm.program_id || ''} onChange={e => setEditForm({ ...editForm, program_id: e.target.value })}>
                  <option value="">Select Program</option>
                  {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment Term <span className="required">*</span></label>
                <select className="form-select" value={editForm.enrollment_term_id || ''} onChange={e => setEditForm({ ...editForm, enrollment_term_id: e.target.value })}>
                  <option value="">Select Term</option>
                  {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Student</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approved By <span className="required">*</span></label>
                <input type="text" className="form-input" value={approveForm.approved_by} onChange={e => setApproveForm({ ...approveForm, approved_by: e.target.value })} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={approveForm.notes || ''} onChange={e => setApproveForm({ ...approveForm, notes: e.target.value || null })} placeholder="Optional notes..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={!approveForm.approved_by || submitting}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Student</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejected By <span className="required">*</span></label>
                <input type="text" className="form-input" value={rejectForm.rejected_by} onChange={e => setRejectForm({ ...rejectForm, rejected_by: e.target.value })} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={rejectForm.reason} onChange={e => setRejectForm({ ...rejectForm, reason: e.target.value })} placeholder="Reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={!rejectForm.rejected_by || !rejectForm.reason || submitting}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {showOverrideModal && selectedValidation && (
        <div className="modal-overlay" onClick={() => setShowOverrideModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Override Validation</h2>
              <button className="modal-close" onClick={() => setShowOverrideModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius)' }}>
                <strong>Rule:</strong> {selectedValidation.rule_code}<br />
                <strong>Error:</strong> {selectedValidation.error_message}
              </div>
              <div className="form-group">
                <label className="form-label">Overridden By <span className="required">*</span></label>
                <input type="text" className="form-input" value={overrideForm.overridden_by} onChange={e => setOverrideForm({ ...overrideForm, overridden_by: e.target.value })} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={overrideForm.reason} onChange={e => setOverrideForm({ ...overrideForm, reason: e.target.value })} placeholder="Reason for override..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowOverrideModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleOverride} disabled={!overrideForm.overridden_by || !overrideForm.reason || submitting}>{submitting ? 'Overriding...' : 'Override'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}