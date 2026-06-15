import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_extraction_job, cancel_extraction_job, list_extracted_data, update_extracted_data, get_document, get_agent } from '../api-client';
import type { ExtractionJobResponse, ExtractedDataResponse, ExtractedDataUpdateRequest, DocumentResponse, AgentResponse } from '../types';
import { VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExtractionJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<ExtractionJobResponse | null>(null);
  const [doc, setDoc] = useState<DocumentResponse | null>(null);
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedDataResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditData, setShowEditData] = useState(false);
  const [selectedData, setSelectedData] = useState<ExtractedDataResponse | null>(null);
  const [dataForm, setDataForm] = useState<ExtractedDataUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const j = await get_extraction_job(id);
      setJob(j);
      const [d, ed] = await Promise.all([
        get_document(j.document_id),
        list_extracted_data({ job_id: id })
      ]);
      setDoc(d);
      setExtractedData(ed.items);
      if (j.agent_id) {
        const a = await get_agent(j.agent_id);
        setAgent(a);
      }
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this job?')) return;
    setSubmitting(true);
    try {
      const updated = await cancel_extraction_job(id);
      setJob(updated);
      showToast('success', 'Job cancelled');
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdateData = async () => {
    if (!selectedData) return;
    setSubmitting(true);
    try {
      await update_extracted_data(selectedData.id, dataForm);
      showToast('success', 'Data updated');
      setShowEditData(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openEditData = (data: ExtractedDataResponse) => {
    setSelectedData(data);
    setDataForm({ field_value: data.field_value, validation_status: data.validation_status });
    setShowEditData(true);
  };
  const columns: Column<ExtractedDataResponse>[] = [
    { key: 'field_name', header: 'Field' },
    { key: 'field_value', header: 'Value', render: v => <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', display: 'inline-block' }}>{String(v)}</span> },
    { key: 'field_type', header: 'Type' },
    { key: 'confidence_score', header: 'Confidence', render: v => {
      const score = Number(v) * 100;
      const cls = score < 50 ? 'low' : score < 80 ? 'medium' : 'high';
      return <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="confidence-bar" style={{ width: 60 }}><div className={`confidence-fill ${cls}`} style={{ width: `${score}%` }} /></div><span>{score.toFixed(0)}%</span></div>;
    }},
    { key: 'validation_status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={e => { e.stopPropagation(); openEditData(row); }} title="Edit">✏️</button>
    )}
  ];
  if (loading) return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!job) return <div className="card"><div className="empty-state"><div className="empty-state-title">Job not found</div></div></div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/extraction-jobs')}>← Back to Jobs</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">Extraction Job</h1>
          <p className="page-subtitle">Document: {doc?.filename || job.document_id}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {(job.status === 'queued' || job.status === 'running') && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={submitting}>{submitting ? 'Cancelling...' : '⏹ Cancel'}</button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-card-title">Job Info</div>
          <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value">{job.id}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${job.status}`}>{job.status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value"><span className="pill pill-info">{job.priority}</span></span></div>
          <div className="detail-row"><span className="detail-label">Progress</span><span className="detail-value">{job.progress_percent}%</span></div>
          {job.error_message && <div className="detail-row"><span className="detail-label">Error</span><span className="detail-value" style={{ color: 'var(--error)' }}>{job.error_message}</span></div>}
        </div>
        <div className="detail-card">
          <div className="detail-card-title">Timing</div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(job.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Started</span><span className="detail-value">{job.started_at ? new Date(job.started_at).toLocaleString() : '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Completed</span><span className="detail-value">{job.completed_at ? new Date(job.completed_at).toLocaleString() : '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Agent</span><span className="detail-value">{agent?.name || '—'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header"><h3 className="card-title">Extracted Data ({extractedData.length})</h3></div>
        <DataTable data={extractedData} columns={columns} emptyMessage="No extracted data." />
      </div>
      {showEditData && selectedData && (
        <div className="modal-overlay" onClick={() => setShowEditData(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Extracted Data</h3><button className="modal-close" onClick={() => setShowEditData(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Field: {selectedData.field_name}</label></div>
              <div className="form-group"><label className="form-label">Value<span className="required">*</span></label><textarea className="form-textarea" value={dataForm.field_value || ''} onChange={e => setDataForm(f => ({ ...f, field_value: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Validation Status</label><select className="form-select" value={dataForm.validation_status || ''} onChange={e => setDataForm(f => ({ ...f, validation_status: e.target.value as typeof dataForm.validation_status }))}>{VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditData(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateData} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}