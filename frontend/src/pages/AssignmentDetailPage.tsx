import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_assignment, update_assignment, complete_assignment, extend_assignment_due_date, create_escalation } from '../api-client';
import type { Assignment, AssignmentUpdate, AssignmentCompletion, DueDateExtensionRequest, EscalationCreate, AssignmentStatus, EscalationTier } from '../types';
import { ASSIGNMENT_STATUS_OPTIONS, ESCALATION_TIER_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateTime(d: string | null): string {
  if (!d) return '-';
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: AssignmentStatus): string {
  const map: Record<AssignmentStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', overdue: 'pill-red' };
  return map[status] || 'pill-gray';
}
function getFrameworkPill(fw: string): string {
  const map: Record<string, string> = { SOX: 'pill-purple', HIPAA: 'pill-blue', GDPR: 'pill-teal', ISO_27001: 'pill-indigo', OSHA: 'pill-orange' };
  return map[fw] || 'pill-gray';
}
export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [showExtend, setShowExtend] = useState(false);
  const [showEscalate, setShowEscalate] = useState(false);
  const [editForm, setEditForm] = useState<AssignmentUpdate>({});
  const [completeForm, setCompleteForm] = useState<AssignmentCompletion>({ score: 0, time_spent_minutes: 0 });
  const [extendForm, setExtendForm] = useState<DueDateExtensionRequest>({ new_due_date: '', reason: '' });
  const [escalateForm, setEscalateForm] = useState<EscalationCreate>({ assignment_id: '', tier: 1, escalated_to: '', escalation_reason: '' });
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const a = await get_assignment(id);
      setAssignment(a);
      setEditForm({ due_date: a.due_date, status: a.status });
      setEscalateForm(f => ({ ...f, assignment_id: a.id }));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_assignment(id, editForm);
      showToast('Assignment updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleComplete = async () => {
    if (!id) return;
    try {
      await complete_assignment(id, completeForm);
      showToast('Assignment completed');
      setShowComplete(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleExtend = async () => {
    if (!id) return;
    try {
      await extend_assignment_due_date(id, extendForm);
      showToast('Due date extended');
      setShowExtend(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleEscalate = async () => {
    try {
      await create_escalation(escalateForm);
      showToast('Escalation created');
      setShowEscalate(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!assignment) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assignment Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{assignment.program_name}</span>
            <span className={`pill ${getStatusPill(assignment.status)}`}>{assignment.status}</span>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{assignment.employee_name}</div></div>
            <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{assignment.program_name}</div></div>
            <div className="detail-item"><div className="detail-label">Framework</div><div className="detail-value"><span className={`pill ${getFrameworkPill(assignment.compliance_framework)}`}>{assignment.compliance_framework}</span></div></div>
            <div className="detail-item"><div className="detail-label">Assigned Date</div><div className="detail-value">{formatDate(assignment.assigned_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{formatDate(assignment.due_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(assignment.status)}`}>{assignment.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Score</div><div className="detail-value">{assignment.score !== null ? `${assignment.score}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Time Spent</div><div className="detail-value">{assignment.time_spent_minutes !== null ? `${assignment.time_spent_minutes} min` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Completion Date</div><div className="detail-value">{formatDateTime(assignment.completion_date)}</div></div>
            {assignment.status === 'overdue' && <div className="detail-item"><div className="detail-label">Days Overdue</div><div className="detail-value" style={{ color: 'var(--danger)', fontWeight: 600 }}>{assignment.days_overdue} days</div></div>}
          </div>
          <div className="detail-actions">
            <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
            {assignment.status !== 'completed' && <button className="btn btn-success" style={{ background: 'var(--success)' }} onClick={() => { setCompleteForm({ score: 0, time_spent_minutes: 0 }); setShowComplete(true); }}>Complete</button>}
            {assignment.status !== 'completed' && <button className="btn btn-secondary" onClick={() => { setExtendForm({ new_due_date: '', reason: '' }); setShowExtend(true); }}>Extend Due Date</button>}
            {assignment.status === 'overdue' && <button className="btn btn-danger" onClick={() => setShowEscalate(true)}>Create Escalation</button>}
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Assignment</span>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as AssignmentStatus })}>
                  {ASSIGNMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showComplete && (
        <div className="modal-overlay" onClick={() => setShowComplete(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Complete Assignment</span>
              <button className="modal-close" onClick={() => setShowComplete(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Score (0-100) <span className="required">*</span></label>
                <input className="form-input" type="number" min="0" max="100" value={completeForm.score} onChange={e => setCompleteForm({ ...completeForm, score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Time Spent (minutes) <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" value={completeForm.time_spent_minutes} onChange={e => setCompleteForm({ ...completeForm, time_spent_minutes: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowComplete(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleComplete}>Complete</button>
            </div>
          </div>
        </div>
      )}
      {showExtend && (
        <div className="modal-overlay" onClick={() => setShowExtend(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Extend Due Date</span>
              <button className="modal-close" onClick={() => setShowExtend(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">New Due Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={extendForm.new_due_date} onChange={e => setExtendForm({ ...extendForm, new_due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={extendForm.reason} onChange={e => setExtendForm({ ...extendForm, reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowExtend(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleExtend}>Extend</button>
            </div>
          </div>
        </div>
      )}
      {showEscalate && (
        <div className="modal-overlay" onClick={() => setShowEscalate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Escalation</span>
              <button className="modal-close" onClick={() => setShowEscalate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Tier <span className="required">*</span></label>
                <select className="form-select" value={escalateForm.tier} onChange={e => setEscalateForm({ ...escalateForm, tier: Number(e.target.value) as EscalationTier })}>
                  {ESCALATION_TIER_OPTIONS.map(t => <option key={t} value={t}>Tier {t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Escalated To <span className="required">*</span></label>
                <input className="form-input" value={escalateForm.escalated_to} onChange={e => setEscalateForm({ ...escalateForm, escalated_to: e.target.value })} placeholder="Manager name or email" />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={escalateForm.escalation_reason} onChange={e => setEscalateForm({ ...escalateForm, escalation_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEscalate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEscalate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}