import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_validation_rule, update_validation_rule, delete_validation_rule } from '../api-client';
import type { ValidationRuleResponse, ValidationRuleUpdateRequest, RuleType, Severity } from '../types';
import { RULE_TYPE_OPTIONS, SEVERITY_OPTIONS } from '../types';
export default function ValidationRuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [rule, setRule] = useState<ValidationRuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ValidationRuleUpdateRequest>({});
  const [configJson, setConfigJson] = useState('{}');
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try { const r = await get_validation_rule(id); setRule(r); setEditForm({ name: r.name, description: r.description || '', rule_type: r.rule_type, field_path: r.field_path, rule_config: r.rule_config, error_message: r.error_message, severity: r.severity, is_active: r.is_active }); setConfigJson(JSON.stringify(r.rule_config, null, 2)); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setProcessing('update');
    try { const config = JSON.parse(configJson); await update_validation_rule(id, { ...editForm, rule_config: config }); showToast('Rule updated', 'success'); setShowEdit(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async () => { if (!id || !window.confirm('Are you sure?')) return; try { await delete_validation_rule(id); navigate('/validation-rules'); } catch (e) { showToast((e as Error).message, 'error'); } };
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: 200 }} /></div>;
  if (!rule) return <div className="card"><p>Rule not found</p><button className="btn btn-secondary" onClick={() => navigate('/validation-rules')}>Back</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/validation-rules')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
          <div><h1>{rule.name}</h1><p>Validation rule details</p></div>
        </div>
        <div className="page-actions"><button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button><button className="btn btn-danger" onClick={handleDelete}>Delete</button></div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Rule Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{rule.name}</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value" style={{ textTransform: 'capitalize' }}>{rule.rule_type}</div></div>
          <div className="detail-item"><div className="detail-label">Field Path</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{rule.field_path}</div></div>
          <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={`status-badge ${rule.severity === 'error' ? 'status-failed' : rule.severity === 'warning' ? 'status-pending' : 'status-processing'}`}>{rule.severity}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-badge ${rule.is_active ? 'status-active' : 'status-inactive'}`}><span className="status-dot" />{rule.is_active ? 'Active' : 'Inactive'}</span></div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(rule.created_at).toLocaleString()}</div></div>
        </div>
        {rule.description && <div style={{ marginTop: 20 }}><div className="detail-label">Description</div><p style={{ color: 'var(--text-secondary)' }}>{rule.description}</p></div>}
        <div style={{ marginTop: 20 }}><div className="detail-label">Error Message</div><p style={{ color: 'var(--error)' }}>{rule.error_message}</p></div>
      </div>
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 20 }}>Rule Configuration</h3>
        <pre className="json-view">{JSON.stringify(rule.rule_config, null, 2)}</pre>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Rule</h2><button className="modal-close" onClick={() => setShowEdit(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Rule Type</label><select className="input select" value={editForm.rule_type || ''} onChange={e => setEditForm({ ...editForm, rule_type: e.target.value as RuleType })}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Field Path</label><input className="input" value={editForm.field_path || ''} onChange={e => setEditForm({ ...editForm, field_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Config (JSON)</label><textarea className="input" style={{ minHeight: 100, fontFamily: 'monospace' }} value={configJson} onChange={e => setConfigJson(e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Error Message</label><input className="input" value={editForm.error_message || ''} onChange={e => setEditForm({ ...editForm, error_message: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="input select" value={editForm.severity || ''} onChange={e => setEditForm({ ...editForm, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Active</label><label className="toggle-switch"><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} /><span className="toggle-slider" /></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={processing === 'update'}>{processing === 'update' ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}