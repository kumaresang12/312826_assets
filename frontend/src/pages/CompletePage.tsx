import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_inspection, update_inspection, complete_inspection } from '../api-client';
import type { Inspection, ChecklistItem, CompleteInspectionRequest, ChecklistResult } from '../types';
export default function InspectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showComplete, setShowComplete] = useState(false);
  const [completeForm, setCompleteForm] = useState<CompleteInspectionRequest>({ operator_id: '', password: '', signature_meaning: 'I verify this inspection is accurate' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_inspection(id);
      setInspection(data);
      setChecklist(data.checklist_items.length > 0 ? data.checklist_items : [
        { item_number: 1, description: 'Visual appearance - no scratches or dents', result: 'pending', photo_url: null, notes: null },
        { item_number: 2, description: 'Labels properly applied and legible', result: 'pending', photo_url: null, notes: null },
        { item_number: 3, description: 'All connectors seated properly', result: 'pending', photo_url: null, notes: null },
        { item_number: 4, description: 'No loose components', result: 'pending', photo_url: null, notes: null },
        { item_number: 5, description: 'Packaging materials intact', result: 'pending', photo_url: null, notes: null },
        { item_number: 6, description: 'Serial number matches documentation', result: 'pending', photo_url: null, notes: null },
        { item_number: 7, description: 'Safety seals intact', result: 'pending', photo_url: null, notes: null },
        { item_number: 8, description: 'Final functional check passed', result: 'pending', photo_url: null, notes: null },
      ]);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const updateChecklistItem = async (index: number, result: ChecklistResult) => {
    if (!id) return;
    const updated = [...checklist];
    updated[index] = { ...updated[index], result };
    setChecklist(updated);
    try { await update_inspection(id, { checklist_items: updated }); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleComplete = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await complete_inspection(id, completeForm);
      setShowComplete(false);
      setToast('Inspection completed');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const statusPill = (s: string) => {
    const cls = s === 'pending' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : 'pill-green';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const resultPill = (r: string | null) => {
    if (!r) return '-';
    const cls = r === 'pass' ? 'pill-green' : r === 'fail' ? 'pill-red' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{r}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>;
  if (!inspection) return <div className="card">Inspection not found</div>;
  const canComplete = inspection.status !== 'completed' && checklist.every((c) => c.result !== 'pending');
  return (
    <div>
      <div className="page-header flex-between">
        <div><button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button></div>
        <div className="actions">
          {inspection.status !== 'completed' && (
            <button className="btn btn-success" disabled={!canComplete} onClick={() => setShowComplete(true)}>Complete Inspection</button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Inspection Details</div>
          <div className="detail-row"><span className="detail-label">Serial Number</span><span className="detail-value">{inspection.serial_number}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{statusPill(inspection.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Result</span><span className="detail-value">{resultPill(inspection.overall_result)}</span></div>
          <div className="detail-row"><span className="detail-label">Operator</span><span className="detail-value">{inspection.operator_id}</span></div>
          {inspection.signature_timestamp && (
            <div className="detail-row"><span className="detail-label">Signed</span><span className="detail-value">{new Date(inspection.signature_timestamp).toLocaleString()}</span></div>
          )}
        </div>
      </div>
      <div className="card mt-1">
        <div className="card-title mb-1">Inspection Checklist</div>
        {checklist.map((item, idx) => (
          <div key={item.item_number} className="checklist-item">
            <span className="checklist-num">{item.item_number}</span>
            <span className="checklist-desc">{item.description}</span>
            <div className="checklist-actions">
              <button className={`checklist-btn ${item.result === 'pass' ? 'active-pass' : ''}`} onClick={() => updateChecklistItem(idx, 'pass')} disabled={inspection.status === 'completed'}>Pass</button>
              <button className={`checklist-btn ${item.result === 'fail' ? 'active-fail' : ''}`} onClick={() => updateChecklistItem(idx, 'fail')} disabled={inspection.status === 'completed'}>Fail</button>
              <button className={`checklist-btn ${item.result === 'na' ? 'active-na' : ''}`} onClick={() => updateChecklistItem(idx, 'na')} disabled={inspection.status === 'completed'}>N/A</button>
            </div>
          </div>
        ))}
      </div>
      {showComplete && (
        <div className="modal-overlay" onClick={() => setShowComplete(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Complete Inspection</span><button className="modal-close" onClick={() => setShowComplete(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Sign to confirm this inspection is complete and accurate.</p>
              <div className="form-group"><label className="form-label">Operator ID <span className="form-required">*</span></label><input className="form-input" value={completeForm.operator_id} onChange={(e) => setCompleteForm({ ...completeForm, operator_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Password <span className="form-required">*</span></label><input type="password" className="form-input" value={completeForm.password} onChange={(e) => setCompleteForm({ ...completeForm, password: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Signature Meaning <span className="form-required">*</span></label><input className="form-input" value={completeForm.signature_meaning} onChange={(e) => setCompleteForm({ ...completeForm, signature_meaning: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowComplete(false)}>Cancel</button><button className="btn btn-success" disabled={submitting} onClick={handleComplete}>{submitting ? 'Signing...' : 'Sign & Complete'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}