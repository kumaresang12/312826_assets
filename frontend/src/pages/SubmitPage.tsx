import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_application,
  update_application,
  submit_application,
  get_application_eligibility,
  list_transfer_credits,
  create_transfer_credit,
  update_transfer_credit,
  delete_transfer_credit
} from '../api-client';
import type {
  ApplicationResponse,
  ApplicationUpdate,
  EligibilityResultResponse,
  TransferCreditResponse,
  TransferCreditCreate,
  TransferCreditUpdate,
  IntakeChannel
} from '../types';
import { INTAKE_CHANNEL_OPTIONS, GPA_SCALE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<string, string> = {
  draft: 'pill-gray',
  submitted: 'pill-blue',
  under_review: 'pill-yellow',
  approved: 'pill-green',
  rejected: 'pill-red',
  withdrawn: 'pill-gray'
};
const eligibilityPillClass: Record<string, string> = {
  pending: 'pill-gray',
  passed: 'pill-green',
  failed: 'pill-red',
  needs_review: 'pill-yellow'
};
const validationPillClass: Record<string, string> = {
  pending: 'pill-gray',
  validated: 'pill-green',
  rejected: 'pill-red',
  needs_review: 'pill-yellow'
};
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityResultResponse | null>(null);
  const [credits, setCredits] = useState<TransferCreditResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [editCredit, setEditCredit] = useState<TransferCreditResponse | null>(null);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [creditForm, setCreditForm] = useState<TransferCreditCreate>({
    application_id: '',
    source_institution: '',
    course_code: '',
    course_name: '',
    credit_hours: 3
  });
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [appData, creditsData] = await Promise.all([
          get_application(id),
          list_transfer_credits({ application_id: id })
        ]);
        setApp(appData);
        setCredits(creditsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!app) return;
    setForm({
      first_name: app.first_name,
      last_name: app.last_name,
      email: app.email,
      phone: app.phone,
      ssn_last_four: app.ssn_last_four,
      date_of_birth: app.date_of_birth,
      previous_institution: app.previous_institution,
      previous_gpa: app.previous_gpa,
      gpa_scale: app.gpa_scale as ApplicationUpdate['gpa_scale'],
      intended_major: app.intended_major,
      notes: app.notes
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setShowEditModal(false);
      setToast('Application updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleSubmitApp = async () => {
    if (!id || !window.confirm('Submit this application for processing?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_application(id);
      setApp(updated);
      setToast('Application submitted successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleViewEligibility = async () => {
    if (!id) return;
    setLoadingEligibility(true);
    try {
      const result = await get_application_eligibility(id);
      setEligibility(result);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoadingEligibility(false);
    }
  };
  const openAddCredit = () => {
    setEditCredit(null);
    setCreditForm({
      application_id: id || '',
      source_institution: '',
      course_code: '',
      course_name: '',
      credit_hours: 3
    });
    setShowCreditModal(true);
  };
  const openEditCredit = (credit: TransferCreditResponse) => {
    setEditCredit(credit);
    setCreditForm({
      application_id: credit.application_id,
      source_institution: credit.source_institution,
      course_code: credit.course_code,
      course_name: credit.course_name,
      credit_hours: credit.credit_hours,
      grade: credit.grade,
      equivalent_course_code: credit.equivalent_course_code,
      equivalent_course_name: credit.equivalent_course_name
    });
    setShowCreditModal(true);
  };
  const handleCreditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editCredit) {
        const updated = await update_transfer_credit(editCredit.id, creditForm as TransferCreditUpdate);
        setCredits(credits.map(c => c.id === updated.id ? updated : c));
        setToast('Transfer credit updated');
      } else {
        const created = await create_transfer_credit(creditForm);
        setCredits([...credits, created]);
        setToast('Transfer credit added');
      }
      setShowCreditModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteCredit = async (creditId: string) => {
    if (!window.confirm('Delete this transfer credit?')) return;
    try {
      await delete_transfer_credit(creditId);
      setCredits(credits.filter(c => c.id !== creditId));
      setToast('Transfer credit deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const creditColumns: Column<TransferCreditResponse>[] = [
    { key: 'source_institution', header: 'Institution' },
    { key: 'course_code', header: 'Course Code' },
    { key: 'course_name', header: 'Course Name' },
    { key: 'credit_hours', header: 'Credits' },
    { key: 'grade', header: 'Grade', render: v => String(v ?? '—') },
    { key: 'equivalent_course_code', header: 'Equivalent', render: v => String(v ?? '—') },
    {
      key: 'validation_status',
      header: 'Status',
      render: v => <span className={`pill ${validationPillClass[String(v)]}`}>{String(v).replace(/_/g, ' ')}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditCredit(row)}>Edit</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDeleteCredit(row.id)}>Delete</button>
        </div>
      )
    }
  ];
  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!app) return <div className="error">Application not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Application {app.application_number}</h1>
          <span className={`pill ${statusPillClass[app.status]}`}>{app.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          {app.status === 'draft' && (
            <button className="btn btn-primary" onClick={handleSubmitApp} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
          {app.status !== 'draft' && (
            <button className="btn btn-secondary" onClick={handleViewEligibility} disabled={loadingEligibility}>
              {loadingEligibility ? 'Loading...' : 'View Eligibility'}
            </button>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="detail-section">
          <div className="detail-section-title">Personal Information</div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Full Name</div>
              <div className="detail-value">{app.first_name} {app.last_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{app.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{app.phone || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{app.date_of_birth}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">SSN (last 4)</div>
              <div className="detail-value">{app.ssn_last_four || '—'}</div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Academic Information</div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Previous Institution</div>
              <div className="detail-value">{app.previous_institution || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Previous GPA</div>
              <div className="detail-value">{app.previous_gpa ?? '—'} {app.gpa_scale ? `(${app.gpa_scale} scale)` : ''}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Normalized GPA</div>
              <div className="detail-value">{app.normalized_gpa ?? '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Intended Major</div>
              <div className="detail-value">{app.intended_major || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Transfer Credits</div>
              <div className="detail-value">{app.total_transfer_credits}</div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Application Details</div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Intake Channel</div>
              <div className="detail-value">{app.intake_channel.replace(/_/g, ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Eligibility Status</div>
              <div className="detail-value">
                {app.eligibility_status ? (
                  <span className={`pill ${eligibilityPillClass[app.eligibility_status]}`}>
                    {app.eligibility_status.replace(/_/g, ' ')}
                  </span>
                ) : '—'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Duplicate Flag</div>
              <div className="detail-value">{app.duplicate_flag ? '⚠️ Yes' : 'No'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Submitted At</div>
              <div className="detail-value">{app.submitted_at ? new Date(app.submitted_at).toLocaleString() : '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(app.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
        {app.notes && (
          <div className="detail-section">
            <div className="detail-section-title">Notes</div>
            <p style={{ color: 'var(--gray-600)' }}>{app.notes}</p>
          </div>
        )}
      </div>
      {eligibility && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="detail-section">
            <div className="detail-section-title">
              Eligibility Results
              <span className={`pill ${eligibilityPillClass[eligibility.overall_status]}`} style={{ marginLeft: '12px' }}>
                {eligibility.overall_status.replace(/_/g, ' ')}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--gray-500)', marginBottom: '12px' }}>
              Checked at: {new Date(eligibility.checked_at).toLocaleString()}
            </p>
            {eligibility.rules_checked.map((rule, idx) => (
              <div key={idx} className={`eligibility-rule ${rule.status}`}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500 }}>{rule.rule_name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-500)' }}>{rule.rule_code}</div>
                  <div style={{ fontSize: '14px', marginTop: '4px' }}>{rule.message}</div>
                </div>
                <span className={`pill ${rule.status === 'passed' ? 'pill-green' : rule.status === 'failed' ? 'pill-red' : 'pill-yellow'}`}>
                  {rule.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Transfer Credits</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddCredit}>+ Add Credit</button>
        </div>
        <DataTable data={credits} columns={creditColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Previous Institution</label>
                  <input type="text" className="form-input" value={form.previous_institution || ''} onChange={e => setForm({ ...form, previous_institution: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Previous GPA</label>
                    <input type="number" className="form-input" step="0.01" value={form.previous_gpa ?? ''} onChange={e => setForm({ ...form, previous_gpa: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GPA Scale</label>
                    <select className="form-select" value={form.gpa_scale || ''} onChange={e => setForm({ ...form, gpa_scale: e.target.value as ApplicationUpdate['gpa_scale'] || null })}>
                      <option value="">Select</option>
                      {GPA_SCALE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Intended Major</label>
                  <input type="text" className="form-input" value={form.intended_major || ''} onChange={e => setForm({ ...form, intended_major: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showCreditModal && (
        <div className="modal-overlay" onClick={() => setShowCreditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editCredit ? 'Edit Transfer Credit' : 'Add Transfer Credit'}</h2>
              <button className="modal-close" onClick={() => setShowCreditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Source Institution</label>
                  <input type="text" className="form-input" required value={creditForm.source_institution} onChange={e => setCreditForm({ ...creditForm, source_institution: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Course Code</label>
                    <input type="text" className="form-input" required value={creditForm.course_code} onChange={e => setCreditForm({ ...creditForm, course_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Credit Hours</label>
                    <input type="number" className="form-input" required min="0.5" max="12" step="0.5" value={creditForm.credit_hours} onChange={e => setCreditForm({ ...creditForm, credit_hours: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Course Name</label>
                  <input type="text" className="form-input" required value={creditForm.course_name} onChange={e => setCreditForm({ ...creditForm, course_name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <input type="text" className="form-input" maxLength={5} value={creditForm.grade || ''} onChange={e => setCreditForm({ ...creditForm, grade: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Equivalent Course Code</label>
                    <input type="text" className="form-input" value={creditForm.equivalent_course_code || ''} onChange={e => setCreditForm({ ...creditForm, equivalent_course_code: e.target.value || null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Equivalent Course Name</label>
                  <input type="text" className="form-input" value={creditForm.equivalent_course_name || ''} onChange={e => setCreditForm({ ...creditForm, equivalent_course_name: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editCredit ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('successfully') || toast.includes('updated') || toast.includes('added') || toast.includes('deleted') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}