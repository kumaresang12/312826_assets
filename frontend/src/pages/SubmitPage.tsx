import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, delete_application, submit_application, record_decision, list_documents, create_document, delete_document, validate_document, list_tasks, create_task, complete_task } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DecisionCreate, DocumentResponse, DocumentCreate, TaskResponse, TaskCreate, TaskCompletion } from '../types';
import { DECISION_OPTIONS, DOCUMENT_TYPE_OPTIONS, TASK_TYPE_OPTIONS, ASSIGNED_ROLE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', documents_pending: 'pill-yellow', under_review: 'pill-orange', approved: 'pill-green', conditionally_approved: 'pill-teal', denied: 'pill-red', committee_review: 'pill-purple' };
  return map[s] || 'pill-gray';
};
const validationPillClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-gray', processing: 'pill-blue', validated: 'pill-green', failed: 'pill-red', requires_review: 'pill-yellow' };
  return map[s] || 'pill-gray';
};
const taskStatusPillClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', escalated: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [decisionForm, setDecisionForm] = useState<DecisionCreate>({ decision: 'approved', reason: '' });
  const [docForm, setDocForm] = useState<DocumentCreate>({ application_id: id || '', document_type: 'bank_statement', file_name: '', file_url: '' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ application_id: id || '', task_type: 'document_validation', assigned_role: 'operations', title: '', priority: 'medium' });
  const [completeForm, setCompleteForm] = useState<TaskCompletion>({ outcome: '' });
  const [submitting, setSubmitting] = useState(false);
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, docsData, tasksData] = await Promise.all([
        get_application(id),
        list_documents({ application_id: id }),
        list_tasks({ application_id: id }),
      ]);
      setApp(appData);
      setDocs(docsData.items);
      setTasks(tasksData.items);
      setEditForm({
        applicant_phone: appData.applicant_phone,
        loan_amount: appData.loan_amount,
        property_value: appData.property_value,
        property_address: appData.property_address,
        monthly_income: appData.monthly_income || undefined,
        monthly_debt: appData.monthly_debt || undefined,
        credit_score: appData.credit_score || undefined,
        notes: appData.notes || '',
      });
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_application(id, editForm);
      setShowEditModal(false);
      setToast('Application updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_application(id);
      setToast('Application submitted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDecision = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await record_decision(id, decisionForm);
      setShowDecisionModal(false);
      setToast('Decision recorded');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      navigate('/applications');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateDoc = async () => {
    setSubmitting(true);
    try {
      await create_document({ ...docForm, application_id: id || '' });
      setShowDocModal(false);
      setDocForm({ application_id: id || '', document_type: 'bank_statement', file_name: '', file_url: '' });
      setToast('Document uploaded');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleValidateDoc = async (docId: string) => {
    setValidatingId(docId);
    try {
      await validate_document(docId);
      setToast('Validation initiated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setValidatingId(null); }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast('Document deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateTask = async () => {
    setSubmitting(true);
    try {
      await create_task({ ...taskForm, application_id: id || '' });
      setShowTaskModal(false);
      setTaskForm({ application_id: id || '', task_type: 'document_validation', assigned_role: 'operations', title: '', priority: 'medium' });
      setToast('Task created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCompleteTask = async () => {
    if (!selectedTaskId) return;
    setSubmitting(true);
    try {
      await complete_task(selectedTaskId, completeForm);
      setShowCompleteModal(false);
      setCompleteForm({ outcome: '' });
      setSelectedTaskId(null);
      setToast('Task completed');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="empty-state">Application not found</div>;
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'validation_status', header: 'Status', render: (v) => <span className={`pill ${validationPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'ocr_confidence_score', header: 'Confidence', render: (v) => v !== null ? `${(v as number).toFixed(0)}%` : '-' },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'task_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'assigned_role', header: 'Role', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${taskStatusPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as string)}`}>{v as string}</span> },
    { key: 'due_date', header: 'Due', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)}>← Back to Applications</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">{app.application_number}</h1>
          <span className={`pill ${statusPillClass(app.status)}`}>{app.status.replace(/_/g, ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          {app.status === 'draft' && <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {app.status === 'under_review' && <button className="btn btn-primary" onClick={() => setShowDecisionModal(true)}>Record Decision</button>}
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Applicant Information</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{app.applicant_first_name} {app.applicant_last_name}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{app.applicant_email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{app.applicant_phone}</div></div>
            <div className="detail-item"><div className="detail-label">Employment</div><div className="detail-value">{app.employment_status?.replace(/_/g, ' ') || '-'}</div></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Loan Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Loan Amount</div><div className="detail-value">{formatCurrency(app.loan_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Property Value</div><div className="detail-value">{formatCurrency(app.property_value)}</div></div>
            <div className="detail-item"><div className="detail-label">LTV Ratio</div><div className="detail-value">{app.ltv_ratio !== null ? `${app.ltv_ratio.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Loan Purpose</div><div className="detail-value">{app.loan_purpose.replace(/_/g, ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Property Address</div><div className="detail-value">{app.property_address}</div></div>
            <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{app.credit_score || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value">{app.monthly_income !== null ? formatCurrency(app.monthly_income) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Debt</div><div className="detail-value">{app.monthly_debt !== null ? formatCurrency(app.monthly_debt) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">DTI Ratio</div><div className="detail-value">{app.dti_ratio !== null ? `${app.dti_ratio.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Decision Type</div><div className="detail-value">{app.decision_type?.replace(/_/g, ' ') || '-'}</div></div>
          </div>
          {app.notes && <div style={{ marginTop: '1rem' }}><div className="detail-label">Notes</div><div className="detail-value">{app.notes}</div></div>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Documents</span>
          <button className="btn btn-sm btn-primary" onClick={() => setShowDocModal(true)}>+ Upload Document</button>
        </div>
        <div className="card-body">
          <DataTable<DocumentResponse>
            data={docs}
            columns={docColumns}
            actions={(r) => (
              <div className="actions-row">
                <button className="btn btn-sm btn-secondary" disabled={validatingId === r.id} onClick={() => handleValidateDoc(r.id)}>{validatingId === r.id ? 'Validating...' : 'Validate'}</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDeleteDoc(r.id)}>Delete</button>
              </div>
            )}
          />
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Tasks</span>
          <button className="btn btn-sm btn-primary" onClick={() => setShowTaskModal(true)}>+ Create Task</button>
        </div>
        <div className="card-body">
          <DataTable<TaskResponse>
            data={tasks}
            columns={taskColumns}
            actions={(r) => (
              <div className="actions-row">
                {r.status !== 'completed' && (
                  <button className="btn btn-sm btn-primary" onClick={() => { setSelectedTaskId(r.id); setShowCompleteModal(true); }}>Complete</button>
                )}
              </div>
            )}
          />
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.applicant_phone || ''} onChange={(e) => setEditForm({ ...editForm, applicant_phone: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Loan Amount</label><input className="form-input" type="number" value={editForm.loan_amount || ''} onChange={(e) => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Property Value</label><input className="form-input" type="number" value={editForm.property_value || ''} onChange={(e) => setEditForm({ ...editForm, property_value: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Property Address</label><input className="form-input" value={editForm.property_address || ''} onChange={(e) => setEditForm({ ...editForm, property_address: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Monthly Income</label><input className="form-input" type="number" value={editForm.monthly_income || ''} onChange={(e) => setEditForm({ ...editForm, monthly_income: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Monthly Debt</label><input className="form-input" type="number" value={editForm.monthly_debt || ''} onChange={(e) => setEditForm({ ...editForm, monthly_debt: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Credit Score</label><input className="form-input" type="number" value={editForm.credit_score || ''} onChange={(e) => setEditForm({ ...editForm, credit_score: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Decision</h2><button className="modal-close" onClick={() => setShowDecisionModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Decision</label><select className="form-select" value={decisionForm.decision} onChange={(e) => setDecisionForm({ ...decisionForm, decision: e.target.value as DecisionCreate['decision'] })}>{DECISION_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-textarea" value={decisionForm.reason} onChange={(e) => setDecisionForm({ ...decisionForm, reason: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Conditions</label><textarea className="form-textarea" value={decisionForm.conditions || ''} onChange={(e) => setDecisionForm({ ...decisionForm, conditions: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDecisionModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !decisionForm.reason} onClick={handleDecision}>{submitting ? 'Submitting...' : 'Submit Decision'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Upload Document</h2><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value as DocumentCreate['document_type'] })}>{DOCUMENT_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={docForm.file_name} onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={docForm.file_url} onChange={(e) => setDocForm({ ...docForm, file_url: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={(e) => setDocForm({ ...docForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !docForm.file_name || !docForm.file_url} onClick={handleCreateDoc}>{submitting ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Task</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={taskForm.task_type} onChange={(e) => setTaskForm({ ...taskForm, task_type: e.target.value as TaskCreate['task_type'] })}>{TASK_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Assigned Role</label><select className="form-select" value={taskForm.assigned_role} onChange={(e) => setTaskForm({ ...taskForm, assigned_role: e.target.value as TaskCreate['assigned_role'] })}>{ASSIGNED_ROLE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskCreate['priority'] })}>{PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="datetime-local" value={taskForm.due_date || ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !taskForm.title} onClick={handleCreateTask}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showCompleteModal && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Complete Task</h2><button className="modal-close" onClick={() => setShowCompleteModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Outcome</label><input className="form-input" value={completeForm.outcome} onChange={(e) => setCompleteForm({ ...completeForm, outcome: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={completeForm.notes || ''} onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !completeForm.outcome} onClick={handleCompleteTask}>{submitting ? 'Completing...' : 'Complete'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('updated') || toast.includes('created') || toast.includes('completed') || toast.includes('uploaded') || toast.includes('submitted') || toast.includes('deleted') || toast.includes('initiated') || toast.includes('recorded') ? 'success' : 'error'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}