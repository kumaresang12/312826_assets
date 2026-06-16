import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_student_attendance_summary, update_student } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceSummary } from '../types';
import { GRADE_LEVEL_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    demographics: true, emergencyContact: false, accommodations: false, attendanceSummary: true
  });
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [studentData, summaryData] = await Promise.all([
          get_student(id),
          get_student_attendance_summary(id)
        ]);
        setStudent(studentData);
        setSummary(summaryData);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const toggleSection = (key: string) => {
    setOpenSections(s => ({ ...s, [key]: !s[key] }));
  };
  const openEdit = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      middle_name: student.middle_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      enrollment_status: student.enrollment_status,
      email: student.email,
      phone: student.phone,
      address: student.address,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship,
      has_iep: student.has_iep,
      has_504_plan: student.has_504_plan,
      accommodation_notes: student.accommodation_notes
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setShowModal(false);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return (
      <div className="detail-page">
        <div className="loading-spinner" />
      </div>
    );
  }
  if (!student) {
    return (
      <div className="detail-page">
        <div className="empty-state">
          <div className="empty-state-title">Student not found</div>
          <button className="btn btn-primary" onClick={() => navigate('/students')}>Back to Students</button>
        </div>
      </div>
    );
  }
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-avatar">{student.first_name[0]}{student.last_name[0]}</div>
          <div>
            <h1 className="detail-name">{student.full_name}</h1>
            <div className="detail-meta">
              {student.student_number} • Grade {student.grade_level} • 
              <span className={`pill pill-${student.enrollment_status}`} style={{ marginLeft: '8px' }}>{student.enrollment_status}</span>
              {student.has_iep && <span className="badge badge-iep">IEP</span>}
              {student.has_504_plan && <span className="badge badge-504">504</span>}
            </div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit Student</button>
        </div>
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('demographics')}>
          <h3 className="collapsible-title">📋 Demographics</h3>
          <span className={`collapsible-icon ${openSections.demographics ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.demographics && (
          <div className="collapsible-content">
            <div className="info-grid">
              <div className="info-item"><span className="info-label">Date of Birth</span><span className="info-value">{student.date_of_birth}</span></div>
              <div className="info-item"><span className="info-label">Email</span><span className="info-value">{student.email || '-'}</span></div>
              <div className="info-item"><span className="info-label">Phone</span><span className="info-value">{student.phone || '-'}</span></div>
              <div className="info-item"><span className="info-label">Address</span><span className="info-value">{student.address || '-'}</span></div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('emergencyContact')}>
          <h3 className="collapsible-title">🚨 Emergency Contact</h3>
          <span className={`collapsible-icon ${openSections.emergencyContact ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.emergencyContact && (
          <div className="collapsible-content">
            <div className="info-grid">
              <div className="info-item"><span className="info-label">Contact Name</span><span className="info-value">{student.emergency_contact_name || '-'}</span></div>
              <div className="info-item"><span className="info-label">Contact Phone</span><span className="info-value">{student.emergency_contact_phone || '-'}</span></div>
              <div className="info-item"><span className="info-label">Relationship</span><span className="info-value">{student.emergency_contact_relationship || '-'}</span></div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('accommodations')}>
          <h3 className="collapsible-title">♿ Accommodations</h3>
          <span className={`collapsible-icon ${openSections.accommodations ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.accommodations && (
          <div className="collapsible-content">
            <div className="info-grid">
              <div className="info-item"><span className="info-label">Has IEP</span><span className="info-value">{student.has_iep ? 'Yes' : 'No'}</span></div>
              <div className="info-item"><span className="info-label">Has 504 Plan</span><span className="info-value">{student.has_504_plan ? 'Yes' : 'No'}</span></div>
              <div className="info-item" style={{ gridColumn: 'span 2' }}><span className="info-label">Accommodation Notes</span><span className="info-value">{student.accommodation_notes || '-'}</span></div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('attendanceSummary')}>
          <h3 className="collapsible-title">📊 Attendance Summary</h3>
          <span className={`collapsible-icon ${openSections.attendanceSummary ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.attendanceSummary && summary && (
          <div className="collapsible-content">
            <div className="info-grid">
              <div className="info-item"><span className="info-label">Total Days</span><span className="info-value">{summary.total_days}</span></div>
              <div className="info-item"><span className="info-label">Present</span><span className="info-value" style={{ color: 'var(--accent-green)' }}>{summary.present_count}</span></div>
              <div className="info-item"><span className="info-label">Absent</span><span className="info-value" style={{ color: 'var(--accent-red)' }}>{summary.absent_count}</span></div>
              <div className="info-item"><span className="info-label">Late</span><span className="info-value" style={{ color: 'var(--accent-yellow)' }}>{summary.late_count}</span></div>
              <div className="info-item"><span className="info-label">Excused</span><span className="info-value">{summary.excused_count}</span></div>
              <div className="info-item"><span className="info-label">Unexcused</span><span className="info-value">{summary.unexcused_count}</span></div>
              <div className="info-item">
                <span className="info-label">Attendance Rate</span>
                <span className="info-value" style={{ fontSize: '24px', fontWeight: 700 }}>{(summary.attendance_rate * 100).toFixed(1)}%</span>
              </div>
              <div className="info-item">
                <span className="info-label">Chronic Absence</span>
                <span className="info-value">{summary.is_chronic_absence ? <span style={{ color: 'var(--accent-red)' }}>⚠️ Yes</span> : 'No'}</span>
              </div>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <select className="form-input" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as StudentUpdate['grade_level'] }))}>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Status</label>
                    <select className="form-input" value={form.enrollment_status || ''} onChange={e => setForm(f => ({ ...f, enrollment_status: e.target.value as StudentUpdate['enrollment_status'] }))}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '24px' }}>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_iep || false} onChange={e => setForm(f => ({ ...f, has_iep: e.target.checked }))} />
                    Has IEP
                  </label>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_504_plan || false} onChange={e => setForm(f => ({ ...f, has_504_plan: e.target.checked }))} />
                    Has 504 Plan
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}