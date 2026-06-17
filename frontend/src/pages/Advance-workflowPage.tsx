import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, advance_claim_workflow } from '../api-client';
import type { ClaimResponse, ClaimUpdate, WorkflowAdvanceRequest } from '../types';
import { WORKFLOW_ACTION_OPTIONS } from '../types';
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ClaimResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [workflowForm, setWorkflowForm] = useState<WorkflowAdvanceRequest>({ action: 'approve' });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const res = await get_claim(id);
        setData(res);
        setEditForm({
          diagnosis_code: res.diagnosis_code,
          procedure_code: res.procedure_code,
          claim_amount: res.claim_amount,
          provider_name: res.provider_name,
          notes: res.notes || '',
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const res = await update_claim(id, editForm);
      setData(res);
      setShowEdit(false);
      setToast('Claim updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAdvanceWorkflow = async () => {
    if (!id) return;
    setAdvancing(true);
    try {
      const res = await advance_claim_workflow(id, workflowForm);
      setData(res);
      setShowWorkflow(false);
      setWorkflowForm({ action: 'approve' });
      setToast('Workflow advanced successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAdvancing(false);
    }
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      submitted: 'pill-blue', in_review: 'pill-yellow', pending_approval: 'pill-orange',
      approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple', appealed: 'pill-cyan',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getStagePill = (stage: string) => {
    const colors: Record<string, string> = {
      intake: 'pill-blue', eligibility: 'pill-yellow', medical_review: 'pill-orange',
      approval: 'pill-purple', payment: 'pill-green', closed: 'pill-gray',
    };
    return <span className={`pill ${colors[stage] || 'pill-gray'}`}>{stage.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: string) => {
    const colors: Record<string, string> = { standard: 'pill-gray', complex: 'pill-yellow', high_risk: 'pill-red' };
    return <span className={`pill ${colors[priority] || 'pill-gray'}`}>{priority.replace('_', ' ')}</span>;
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="error">Claim not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claim: {data.claim_number}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-success" onClick={() => setShowWorkflow(true)}>Advance Workflow</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-section">
            <h3>Claim Information</h3>
            <div className="detail-row"><span className="detail-label">Claim Number</span><span className="detail-value">{data.claim_number}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(data.status)}</div>
            <div className="detail-row"><span className="detail-label">Workflow Stage</span>{getStagePill(data.workflow_stage)}</div>
            <div className="detail-row"><span className="detail-label">Priority</span>{getPriorityPill(data.priority)}</div>
            <div className="detail-row"><span className="detail-label">Claim Type</span><span className="detail-value">{data.claim_type}</span></div>
            <div className="detail-row"><span className="detail-label">Service Date</span><span className="detail-value">{data.service_date}</span></div>
          </div>
          <div className="detail-section">
            <h3>Policyholder</h3>
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{data.policyholder_name}</span></div>
            <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{data.member_id}</span></div>
          </div>
          <div className="detail-section">
            <h3>Medical Details</h3>
            <div className="detail-row"><span className="detail-label">Diagnosis Code</span><span className="detail-value">{data.diagnosis_code}</span></div>
            <div className="detail-row"><span className="detail-label">Diagnosis</span><span className="detail-value">{data.diagnosis_description || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">Procedure Code</span><span className="detail-value">{data.procedure_code}</span></div>
            <div className="detail-row"><span className="detail-label">Procedure</span><span className="detail-value">{data.procedure_description || 'N/A'}</span></div>
          </div>
          <div className="detail-section">
            <h3>Financial</h3>
            <div className="detail-row"><span className="detail-label">Claim Amount</span><span className="detail-value">{formatCurrency(data.claim_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{data.approved_amount !== null ? formatCurrency(data.approved_amount) : 'N/A'}</span></div>
          </div>
          <div className="detail-section">
            <h3>Provider</h3>
            <div className="detail-row"><span className="detail-label">Provider Name</span><span className="detail-value">{data.provider_name}</span></div>
            <div className="detail-row"><span className="detail-label">Provider NPI</span><span className="detail-value">{data.provider_npi || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">Facility</span><span className="detail-value">{data.facility_name || 'N/A'}</span></div>
          </div>
          <div className="detail-section">
            <h3>Additional Info</h3>
            <div className="detail-row"><span className="detail-label">Approval Level</span><span className="detail-value">{data.approval_level || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{data.notes || 'N/A'}</span></div>
            {data.denial_reason && <div className="detail-row"><span className="detail-label">Denial Reason</span><span className="detail-value">{data.denial_reason}</span></div>}
            <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{data.created_at.split('T')[0]}</span></div>
            <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{data.updated_at.split('T')[0]}</span></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Diagnosis Code</label>
                  <input type="text" className="form-input" value={editForm.diagnosis_code || ''}
                    onChange={e => setEditForm({ ...editForm, diagnosis_code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Code</label>
                  <input type="text" className="form-input" value={editForm.procedure_code || ''}
                    onChange={e => setEditForm({ ...editForm, procedure_code: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Claim Amount</label>
                  <input type="number" className="form-input" step="0.01" value={editForm.claim_amount || ''}
                    onChange={e => setEditForm({ ...editForm, claim_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider Name</label>
                  <input type="text" className="form-input" value={editForm.provider_name || ''}
                    onChange={e => setEditForm({ ...editForm, provider_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showWorkflow && (
        <div className="modal-overlay" onClick={() => setShowWorkflow(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Advance Workflow</h2>
              <button className="modal-close" onClick={() => setShowWorkflow(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Action</label>
                <select className="form-select" value={workflowForm.action}
                  onChange={e => setWorkflowForm({ ...workflowForm, action: e.target.value as WorkflowAdvanceRequest['action'] })}>
                  {WORKFLOW_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={workflowForm.notes || ''}
                  onChange={e => setWorkflowForm({ ...workflowForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowWorkflow(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleAdvanceWorkflow} disabled={advancing}>
                {advancing ? 'Processing...' : 'Advance'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}