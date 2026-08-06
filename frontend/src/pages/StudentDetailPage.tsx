import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, validate_student } from '../api-client';
import type { StudentResponse, StudentUpdate, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, EDUCATION_LEVEL_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [validating, setValidating] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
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
  const handleEdit = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      address_line1: student.address_line1,
      address_line2: student.address_line2,
      city: student.city,
      state: student.state,
      postal_code: student.postal_code,
      country: student.country,
      prior_education_level: student.prior_education_level,
      gpa: student.gpa,
      intended_program: student.intended_program,
      status: student.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_student(id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleValidate = async () => {
    if (!id) return;
    setValidating(true);
    try {
      const result = await validate_student(id);
      const updated = await get_student(id);
      setStudent(updated);
      setToast(result.passed ? 'Validation passed' : 'Validation completed with errors');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setValidating(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!student) return <div className="card">Student not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>{student.first_name} {student.last_name}</h1>
          <p style={{ color: 'var(--text-muted)' }}>Student #{student.student_number}</p>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={handleValidate} disabled={validating}>
            {validating ? 'Validating...' : 'Validate'}
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${student.status}`}>{student.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Validation</div>
            <div className="detail-value">{student.validation_passed ? <span className="icon-success">✓ Passed</span> : <span className="icon-error">✗ Failed ({student.error_count} errors)</span>}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Intake Channel</div>
            <div className="detail-value">{student.intake_channel}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{student.phone || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">SSN</div>
            <div className="detail-value">{student.ssn_masked || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{new Date(student.date_of_birth).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">
              {student.address_line1 || '-'}{student.address_line2 ? `, ${student.address_line2}` : ''}
              {student.city ? `, ${student.city}` : ''}{student.state ? `, ${student.state}` : ''} {student.postal_code || ''} {student.country}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Prior Education</div>
            <div className="detail-value">{student.prior_education_level || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">GPA</div>
            <div className="detail-value">{student.gpa !== null ? student.gpa.toFixed(2) : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Intended Program</div>
            <div className="detail-value">{student.intended_program || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={editForm.address_line1 || ''} onChange={e => setEditForm(f => ({ ...f, address_line1: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={editForm.address_line2 || ''} onChange={e => setEditForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={editForm.city || ''} onChange={e => setEditForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={editForm.state || ''} onChange={e => setEditForm(f => ({ ...f, state: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input className="form-input" value={editForm.postal_code || ''} onChange={e => setEditForm(f => ({ ...f, postal_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input className="form-input" value={editForm.country || ''} onChange={e => setEditForm(f => ({ ...f, country: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Prior Education</label>
                  <select className="form-select" value={editForm.prior_education_level || ''} onChange={e => setEditForm(f => ({ ...f, prior_education_level: (e.target.value as typeof editForm.prior_education_level) || null }))}>
                    <option value="">Select...</option>
                    {EDUCATION_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA (0-4)</label>
                  <input type="number" min="0" max="4" step="0.01" className="form-input" value={editForm.gpa ?? ''} onChange={e => setEditForm(f => ({ ...f, gpa: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Intended Program</label>
                <input className="form-input" value={editForm.intended_program || ''} onChange={e => setEditForm(f => ({ ...f, intended_program: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}