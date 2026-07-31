import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_work_order, update_work_order, start_work_order, complete_work_order, hold_work_order, resume_work_order, list_station_signoffs, create_station_signoff, list_quality_checks, create_quality_check, list_material_issues, create_material_issue, list_defect_codes } from '../api-client';
import type { WorkOrderResponse, WorkOrderUpdate, StationSignoffResponse, StationSignoffCreate, QualityCheckResponse, QualityCheckCreate, MaterialIssueResponse, MaterialIssueCreate, DefectCodeResponse } from '../types';
import { HOLD_REASON_OPTIONS, SIGNOFF_STATUS_OPTIONS, QUALITY_RESULT_OPTIONS, DEFECT_SEVERITY_OPTIONS, DISPOSITION_OPTIONS, ISSUE_TYPE_OPTIONS } from '../types';

export default function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wo, setWo] = useState<WorkOrderResponse | null>(null);
  const [signoffs, setSignoffs] = useState<StationSignoffResponse[]>([]);
  const [qualityChecks, setQualityChecks] = useState<QualityCheckResponse[]>([]);
  const [materialIssues, setMaterialIssues] = useState<MaterialIssueResponse[]>([]);
  const [defectCodes, setDefectCodes] = useState<DefectCodeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showHoldModal, setShowHoldModal] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showSignoffModal, setShowSignoffModal] = useState(false);
  const [showQualityModal, setShowQualityModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [editForm, setEditForm] = useState<WorkOrderUpdate>({});
  const [startForm, setStartForm] = useState({ operator_id: '' });
  const [completeForm, setCompleteForm] = useState({ operator_id: '', quantity_good: 0, quantity_scrap: 0 });
  const [holdForm, setHoldForm] = useState({ supervisor_id: '', hold_reason: 'Material Shortage' as typeof HOLD_REASON_OPTIONS[number] });
  const [resumeForm, setResumeForm] = useState({ supervisor_id: '' });
  const [signoffForm, setSignoffForm] = useState<StationSignoffCreate>({ work_order_id: '', station_id: '', sequence_number: 1, operator_id: '', duration_minutes: 0 });
  const [qualityForm, setQualityForm] = useState<QualityCheckCreate>({ work_order_id: '', inspector_id: '', checkpoint_id: '', result: 'Pass', defect_code_id: null, defect_severity: null, disposition: null, notes: '' });
  const [issueForm, setIssueForm] = useState<MaterialIssueCreate>({ work_order_id: '', part_number: '', station_id: '', reported_by: '', issue_type: 'Shortage', notes: '' });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [woData, signoffsData, qualityData, issuesData, defectsData] = await Promise.all([
        get_work_order(id),
        list_station_signoffs({ work_order_id: id }),
        list_quality_checks({ work_order_id: id }),
        list_material_issues({ work_order_id: id }),
        list_defect_codes({ is_active: true })
      ]);
      setWo(woData);
      setSignoffs(signoffsData.items);
      setQualityChecks(qualityData.items);
      setMaterialIssues(issuesData.items);
      setDefectCodes(defectsData.items);
      setSignoffForm(prev => ({ ...prev, work_order_id: id }));
      setQualityForm(prev => ({ ...prev, work_order_id: id }));
      setIssueForm(prev => ({ ...prev, work_order_id: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEdit = async () => {
    if (!wo) return;
    try {
      await update_work_order(wo.id, editForm);
      setShowEditModal(false);
      setToast('Work order updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStart = async () => {
    if (!wo) return;
    try {
      await start_work_order(wo.id, startForm.operator_id);
      setShowStartModal(false);
      setStartForm({ operator_id: '' });
      setToast('Work order started');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleComplete = async () => {
    if (!wo) return;
    try {
      await complete_work_order(wo.id, completeForm.operator_id, completeForm.quantity_good, completeForm.quantity_scrap);
      setShowCompleteModal(false);
      setCompleteForm({ operator_id: '', quantity_good: 0, quantity_scrap: 0 });
      setToast('Work order completed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleHold = async () => {
    if (!wo) return;
    try {
      await hold_work_order(wo.id, holdForm.supervisor_id, holdForm.hold_reason);
      setShowHoldModal(false);
      setHoldForm({ supervisor_id: '', hold_reason: 'Material Shortage' });
      setToast('Work order placed on hold');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleResume = async () => {
    if (!wo) return;
    try {
      await resume_work_order(wo.id, resumeForm.supervisor_id);
      setShowResumeModal(false);
      setResumeForm({ supervisor_id: '' });
      setToast('Work order resumed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateSignoff = async () => {
    try {
      await create_station_signoff(signoffForm);
      setShowSignoffModal(false);
      setSignoffForm({ work_order_id: id || '', station_id: '', sequence_number: 1, operator_id: '', duration_minutes: 0 });
      setToast('Sign-off created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateQuality = async () => {
    try {
      await create_quality_check(qualityForm);
      setShowQualityModal(false);
      setQualityForm({ work_order_id: id || '', inspector_id: '', checkpoint_id: '', result: 'Pass', defect_code_id: null, defect_severity: null, disposition: null, notes: '' });
      setToast('Quality check created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateIssue = async () => {
    try {
      await create_material_issue(issueForm);
      setShowIssueModal(false);
      setIssueForm({ work_order_id: id || '', part_number: '', station_id: '', reported_by: '', issue_type: 'Shortage', notes: '' });
      setToast('Material issue reported');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = () => {
    if (!wo) return;
    setEditForm({
      part_description: wo.part_description,
      quantity_ordered: wo.quantity_ordered,
      priority: wo.priority,
      scheduled_start: wo.scheduled_start,
      scheduled_end: wo.scheduled_end
    });
    setShowEditModal(true);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Queued': return 'pill-gray';
      case 'Active': return 'pill-blue';
      case 'On Hold': return 'pill-yellow';
      case 'Complete': return 'pill-green';
      case 'Cancelled': return 'pill-red';
      default: return 'pill-gray';
    }
  };

  const getSignoffStatusClass = (s: string) => {
    switch (s) {
      case 'Pending': return 'pill-yellow';
      case 'Complete': return 'pill-green';
      case 'Skipped': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const getQualityResultClass = (r: string) => {
    switch (r) {
      case 'Pass': return 'pill-green';
      case 'Fail': return 'pill-red';
      case 'Conditional': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };

  const getIssueStatusClass = (s: string) => {
    switch (s) {
      case 'Open': return 'pill-red';
      case 'Assigned': return 'pill-yellow';
      case 'Resolved': return 'pill-green';
      case 'Cancelled': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const getIssueTypeClass = (t: string) => {
    switch (t) {
      case 'Shortage': return 'pill-red';
      case 'Defect': return 'pill-orange';
      case 'Wrong Part': return 'pill-purple';
      default: return 'pill-gray';
    }
  };

  const getProgressClass = (p: number) => {
    if (p <= 50) return 'red';
    if (p <= 80) return 'yellow';
    return 'green';
  };

  const signoffColumns: Column<StationSignoffResponse>[] = [
    { key: 'station_id', header: 'Station' },
    { key: 'sequence_number', header: 'Seq' },
    { key: 'operator_id', header: 'Operator' },
    { key: 'timestamp', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getSignoffStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'duration_minutes', header: 'Duration (min)' }
  ];

  const qualityColumns: Column<QualityCheckResponse>[] = [
    { key: 'checkpoint_id', header: 'Checkpoint' },
    { key: 'inspector_id', header: 'Inspector' },
    { key: 'timestamp', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill ${getQualityResultClass(String(v))}`}>{String(v)}</span> },
    { key: 'defect_code', header: 'Defect Code', render: (v) => String(v || '-') },
    { key: 'defect_severity', header: 'Severity', render: (v) => String(v || '-') },
    { key: 'disposition', header: 'Disposition', render: (v) => String(v || '-') }
  ];

  const issueColumns: Column<MaterialIssueResponse>[] = [
    { key: 'part_number', header: 'Part' },
    { key: 'station_id', header: 'Station' },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'reported_time', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'issue_type', header: 'Type', render: (v) => <span className={`pill ${getIssueTypeClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getIssueStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'age_hours', header: 'Age (hrs)', render: (v) => Number(v).toFixed(1) }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!wo) return <div className="empty-state">Work order not found</div>;

  return (
    <div>
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate('/work-orders')}>← Back</button>
        <h2>{wo.wo_number}</h2>
        <span className={`pill ${getStatusClass(wo.status)}`}>{wo.status}</span>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          {wo.status === 'Queued' && <button className="btn btn-success" onClick={() => setShowStartModal(true)}>Start</button>}
          {wo.status === 'Active' && <button className="btn btn-primary" onClick={() => setShowCompleteModal(true)}>Complete</button>}
          {wo.status === 'Active' && <button className="btn btn-warning" onClick={() => setShowHoldModal(true)}>Hold</button>}
          {wo.status === 'On Hold' && <button className="btn btn-success" onClick={() => setShowResumeModal(true)}>Resume</button>}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Part Number</div>
              <div className="detail-value">{wo.part_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{wo.part_description || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Quantity Ordered</div>
              <div className="detail-value">{wo.quantity_ordered}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Quantity Produced</div>
              <div className="detail-value">{wo.quantity_produced}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Quantity Scrapped</div>
              <div className="detail-value">{wo.quantity_scrapped}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`badge badge-${wo.priority}`}>{wo.priority}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Line ID</div>
              <div className="detail-value">{wo.line_id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">BOM Revision</div>
              <div className="detail-value">{wo.bom_revision || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Routing</div>
              <div className="detail-value">{wo.routing || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Scheduled Start</div>
              <div className="detail-value">{new Date(wo.scheduled_start).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Scheduled End</div>
              <div className="detail-value">{wo.scheduled_end ? new Date(wo.scheduled_end).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Start</div>
              <div className="detail-value">{wo.actual_start ? new Date(wo.actual_start).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual End</div>
              <div className="detail-value">{wo.actual_end ? new Date(wo.actual_end).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div style={{ width: 120 }}>
                  <div className="progress-bar"><div className={`progress-fill ${getProgressClass(wo.progress_percent)}`} style={{ width: `${wo.progress_percent}%` }} /></div>
                  <span style={{ fontSize: 12 }}>{wo.progress_percent.toFixed(0)}%</span>
                </div>
              </div>
            </div>
            {wo.hold_reason && (
              <div className="detail-item">
                <div className="detail-label">Hold Reason</div>
                <div className="detail-value">{wo.hold_reason}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-title">
          Station Sign-offs
          <button className="btn btn-sm btn-primary" onClick={() => setShowSignoffModal(true)}>+ Add Sign-off</button>
        </div>
        <div className="card">
          <DataTable<StationSignoffResponse> data={signoffs} columns={signoffColumns} emptyMessage="No sign-offs recorded" />
        </div>
      </div>

      <div className="section">
        <div className="section-title">
          Quality Checks
          <button className="btn btn-sm btn-primary" onClick={() => setShowQualityModal(true)}>+ Add Quality Check</button>
        </div>
        <div className="card">
          <DataTable<QualityCheckResponse> data={qualityChecks} columns={qualityColumns} emptyMessage="No quality checks recorded" />
        </div>
      </div>

      <div className="section">
        <div className="section-title">
          Material Issues
          <button className="btn btn-sm btn-primary" onClick={() => setShowIssueModal(true)}>+ Report Material Issue</button>
        </div>
        <div className="card">
          <DataTable<MaterialIssueResponse> data={materialIssues} columns={issueColumns} emptyMessage="No material issues" />
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Work Order</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Part Description</label>
                <input className="form-input" value={editForm.part_description || ''} onChange={(e) => setEditForm({ ...editForm, part_description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input className="form-input" type="number" min="1" value={editForm.quantity_ordered || ''} onChange={(e) => setEditForm({ ...editForm, quantity_ordered: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {showStartModal && (
        <div className="modal-overlay" onClick={() => setShowStartModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Start Work Order</span>
              <button className="icon-btn" onClick={() => setShowStartModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Operator ID</label>
                <input className="form-input" value={startForm.operator_id} onChange={(e) => setStartForm({ operator_id: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStartModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleStart}>Start</button>
            </div>
          </div>
        </div>
      )}

      {showCompleteModal && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Complete Work Order</span>
              <button className="icon-btn" onClick={() => setShowCompleteModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Operator ID</label>
                <input className="form-input" value={completeForm.operator_id} onChange={(e) => setCompleteForm({ ...completeForm, operator_id: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Quantity Good</label>
                  <input className="form-input" type="number" min="0" value={completeForm.quantity_good} onChange={(e) => setCompleteForm({ ...completeForm, quantity_good: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Quantity Scrap</label>
                  <input className="form-input" type="number" min="0" value={completeForm.quantity_scrap} onChange={(e) => setCompleteForm({ ...completeForm, quantity_scrap: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleComplete}>Complete</button>
            </div>
          </div>
        </div>
      )}

      {showHoldModal && (
        <div className="modal-overlay" onClick={() => setShowHoldModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Place on Hold</span>
              <button className="icon-btn" onClick={() => setShowHoldModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Supervisor ID</label>
                <input className="form-input" value={holdForm.supervisor_id} onChange={(e) => setHoldForm({ ...holdForm, supervisor_id: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Hold Reason</label>
                <select className="form-input" value={holdForm.hold_reason} onChange={(e) => setHoldForm({ ...holdForm, hold_reason: e.target.value as typeof HOLD_REASON_OPTIONS[number] })}>
                  {HOLD_REASON_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowHoldModal(false)}>Cancel</button>
              <button className="btn btn-warning" onClick={handleHold}>Place on Hold</button>
            </div>
          </div>
        </div>
      )}

      {showResumeModal && (
        <div className="modal-overlay" onClick={() => setShowResumeModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Resume Work Order</span>
              <button className="icon-btn" onClick={() => setShowResumeModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Supervisor ID</label>
                <input className="form-input" value={resumeForm.supervisor_id} onChange={(e) => setResumeForm({ supervisor_id: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResumeModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleResume}>Resume</button>
            </div>
          </div>
        </div>
      )}

      {showSignoffModal && (
        <div className="modal-overlay" onClick={() => setShowSignoffModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Station Sign-off</span>
              <button className="icon-btn" onClick={() => setShowSignoffModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Station ID</label>
                  <input className="form-input" value={signoffForm.station_id} onChange={(e) => setSignoffForm({ ...signoffForm, station_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Sequence</label>
                  <input className="form-input" type="number" min="1" value={signoffForm.sequence_number} onChange={(e) => setSignoffForm({ ...signoffForm, sequence_number: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Operator ID</label>
                  <input className="form-input" value={signoffForm.operator_id} onChange={(e) => setSignoffForm({ ...signoffForm, operator_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (min)</label>
                  <input className="form-input" type="number" min="0" value={signoffForm.duration_minutes} onChange={(e) => setSignoffForm({ ...signoffForm, duration_minutes: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowSignoffModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateSignoff}>Create</button>
            </div>
          </div>
        </div>
      )}

      {showQualityModal && (
        <div className="modal-overlay" onClick={() => setShowQualityModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Quality Check</span>
              <button className="icon-btn" onClick={() => setShowQualityModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Inspector ID</label>
                  <input className="form-input" value={qualityForm.inspector_id} onChange={(e) => setQualityForm({ ...qualityForm, inspector_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Checkpoint ID</label>
                  <input className="form-input" value={qualityForm.checkpoint_id} onChange={(e) => setQualityForm({ ...qualityForm, checkpoint_id: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Result</label>
                <select className="form-input" value={qualityForm.result} onChange={(e) => setQualityForm({ ...qualityForm, result: e.target.value as typeof QUALITY_RESULT_OPTIONS[number] })}>
                  {QUALITY_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {qualityForm.result !== 'Pass' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Defect Code</label>
                    <select className="form-input" value={qualityForm.defect_code_id || ''} onChange={(e) => setQualityForm({ ...qualityForm, defect_code_id: e.target.value || null })}>
                      <option value="">Select...</option>
                      {defectCodes.map(d => <option key={d.id} value={d.id}>{d.code} - {d.description}</option>)}
                    </select>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Severity</label>
                      <select className="form-input" value={qualityForm.defect_severity || ''} onChange={(e) => setQualityForm({ ...qualityForm, defect_severity: (e.target.value || null) as typeof DEFECT_SEVERITY_OPTIONS[number] | null })}>
                        <option value="">Select...</option>
                        {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Disposition</label>
                      <select className="form-input" value={qualityForm.disposition || ''} onChange={(e) => setQualityForm({ ...qualityForm, disposition: (e.target.value || null) as typeof DISPOSITION_OPTIONS[number] | null })}>
                        <option value="">Select...</option>
                        {DISPOSITION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={qualityForm.notes} onChange={(e) => setQualityForm({ ...qualityForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowQualityModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateQuality}>Create</button>
            </div>
          </div>
        </div>
      )}

      {showIssueModal && (
        <div className="modal-overlay" onClick={() => setShowIssueModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Report Material Issue</span>
              <button className="icon-btn" onClick={() => setShowIssueModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Part Number</label>
                  <input className="form-input" value={issueForm.part_number} onChange={(e) => setIssueForm({ ...issueForm, part_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Station ID</label>
                  <input className="form-input" value={issueForm.station_id} onChange={(e) => setIssueForm({ ...issueForm, station_id: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Reported By</label>
                  <input className="form-input" value={issueForm.reported_by} onChange={(e) => setIssueForm({ ...issueForm, reported_by: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Issue Type</label>
                  <select className="form-input" value={issueForm.issue_type} onChange={(e) => setIssueForm({ ...issueForm, issue_type: e.target.value as typeof ISSUE_TYPE_OPTIONS[number] })}>
                    {ISSUE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={issueForm.notes} onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowIssueModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateIssue}>Report</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}