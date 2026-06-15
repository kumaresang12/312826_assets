import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, update_document, delete_document, extract_document, list_extracted_data, update_extracted_data, list_agents, list_configurations } from '../api-client';
import type { DocumentResponse, DocumentUpdateRequest, ExtractedDataResponse, ExtractedDataUpdateRequest, ExtractionOptionsRequest, AgentResponse, ConfigurationResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, PRIORITY_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<DocumentResponse | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedDataResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showExtract, setShowExtract] = useState(false);
  const [showEditData, setShowEditData] = useState(false);
  const [selectedData, setSelectedData] = useState<ExtractedDataResponse | null>(null);
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({});
  const [extractForm, setExtractForm] = useState<ExtractionOptionsRequest>({ priority: 'normal' });
  const [dataForm, setDataForm] = useState<ExtractedDataUpdateRequest>({});
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [configs, setConfigs] = useState<ConfigurationResponse[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [d, ed] = await Promise.all([get_document(id), list_extracted_data({ document_id: id })]);
      setDoc(d);
      setExtractedData(ed.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [a, c] = await Promise.all([list_agents({ status: 'active' }), list_configurations({ is_active: true })]);
        setAgents(a.items);
        setConfigs(c.items);
      } catch {}
    };
    loadOptions();
  }, []);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_document(id, editForm);
      setDoc(updated);
      showToast('success', 'Document updated');
      setShowEdit(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      navigate('/documents');
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const handleExtract = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await extract_document(id, extractForm);
      showToast('success', 'Extraction job started');
      setShowExtract(false);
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
  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
    { key: 'is_manually_corrected', header: 'Corrected', render: v => v ? '✓' : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={e => { e.stopPropagation(); openEditData(row); }} title="Edit">✏️</button>
    )}
  ];
  if (loading) return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!doc) return <div className="card"><div className="empty-state"><div className="empty-state-title">Document not found</div></div></div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/documents')}>← Back to Documents</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">{doc.filename}</h1>
          <p className="page-subtitle">{doc.document_type} • {doc.status}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => { setExtractForm({ priority: 'normal' }); setShowExtract(true); }}>⚙️ Extract</button>
          <button className="btn btn-secondary" onClick={() => { setEditForm({ filename: doc.filename, document_type: doc.document_type }); setShowEdit(true); }}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-card-title">Document Info</div>
          <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value">{doc.id}</span></div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="pill pill-info">{doc.document_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${doc.status}`}>{doc.status}</span></span></div>
          <div className="detail-row"><span className="detail-label">MIME Type</span><span className="detail-value">{doc.mime_type}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-card-title">File Details</div>
          <div className="detail-row"><span className="detail-label">Size</span><span className="detail-value">{formatBytes(doc.file_size_bytes)}</span></div>
          <div className="detail-row"><span className="detail-label">Storage Path</span><span className="detail-value">{doc.storage_path}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(doc.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(doc.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Extracted Data ({extractedData.length})</h3>
        </div>
        <DataTable data={extractedData} columns={columns} emptyMessage="No extracted data yet. Run extraction to populate." />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Document</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Filename</label><input type="text" className="form-input" value={editForm.filename || ''} onChange={e => setEditForm(f => ({ ...f, filename: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Document Type</label><select className="form-select" value={editForm.document_type || ''} onChange={e => setEditForm(f => ({ ...f, document_type: e.target.value as typeof editForm.document_type }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showExtract && (
        <div className="modal-overlay" onClick={() => setShowExtract(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Extract Document</h3><button className="modal-close" onClick={() => setShowExtract(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Agent</label><select className="form-select" value={extractForm.agent_id || ''} onChange={e => setExtractForm(f => ({ ...f, agent_id: e.target.value || undefined }))}><option value="">Default</option>{agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Configuration</label><select className="form-select" value={extractForm.configuration_id || ''} onChange={e => setExtractForm(f => ({ ...f, configuration_id: e.target.value || undefined }))}><option value="">Default</option>{configs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={extractForm.priority || 'normal'} onChange={e => setExtractForm(f => ({ ...f, priority: e.target.value as typeof extractForm.priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExtract(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExtract} disabled={submitting}>{submitting ? 'Starting...' : 'Start'}</button></div>
          </div>
        </div>
      )}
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