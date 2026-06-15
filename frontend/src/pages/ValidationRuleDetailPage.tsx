import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_validation_rule, update_validation_rule, delete_validation_rule, list_validation_results } from '../api-client';
import type { ValidationRuleResponse, ValidationRuleUpdateRequest, ValidationResultResponse } from '../types';
import { RULE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationRuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [rule, setRule] = useState<ValidationRuleResponse | null>(null);
  const [results, setResults] = useState<ValidationResultResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ValidationRuleUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [r, res] = await Promise.all([get_validation_rule(id), list_validation_results({ rule_id: id })]);
      setRule(r);
      setResults(res.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_validation_rule(id, editForm);
      setRule(updated);
      showToast('success', 'Rule updated');
      setShowEdit(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this rule?')) return;
    try {
      await delete_validation_rule(id);
      navigate('/validation-rules');
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const columns: Column<ValidationResultResponse>[] = [
    { key: 'is_valid', header: 'Valid', render: v => <span className={`pill pill-${v ? 'valid' : 'invalid'}`}>{v ? 'Yes' : 'No'}</span> },
    { key: 'validated_value', header: 'Value' },
    { key: 'error_message', header: 'Error', render: v => v || '—' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() }
  ];
  if (loading) return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!rule) return <div className="card"><div className="empty-state"><div className="empty-state-title">Rule not found</div></div></div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/validation-rules')}>← Back to Rules</a>
      <div className="page-header">
        <div><h1 className="page-title">{rule.name}</h1><p className="page-subtitle">{rule.rule_type} rule for {rule.field_name}</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => { setEditForm({ name: rule.name, description: rule.description, rule_type: rule.rule_type, field_name: rule.field_name, rule_definition: rule.rule_definition, error_message: rule.error_message, priority: rule.priority, is_active: rule.is_active }); setShowEdit(true); }}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-card-title">Rule Info</div>
          <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value">{rule.id}</span></div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="pill pill-info">{rule.rule_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Field</span><span className="detail-value">{rule.field_name}</span></div>
          <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value">{rule.priority}</span></div>
          <div className="detail-row"><span className="detail-label">Active</span><span className="detail-value">{rule.is_active ? 'Yes' : 'No'}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-card-title">Configuration</div>
          <div className="detail-row"><span className="detail-label">Error Message</span><span className="detail-value">{rule.error_message}</span></div>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{rule.description || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(rule.created_at).toLocaleString()}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="detail-card-title">Rule Definition</div>
        <div className="json-display">{JSON.stringify(rule.rule_definition, null, 2)}</div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header"><h3 className="card-title">Validation Results ({results.length})</h3></div>
        <DataTable data={results} columns={columns} emptyMessage="No validation results." />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Rule</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Type</label><select className="form-select" value={editForm.rule_type || ''} onChange={e => setEditForm(f => ({ ...f, rule_type: e.target.value as typeof editForm.rule_type }))}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Field Name</label><input type="text" className="form-input" value={editForm.field_name || ''} onChange={e => setEditForm(f => ({ ...f, field_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Definition</label><textarea className="form-textarea monospace" value={JSON.stringify(editForm.rule_definition || {}, null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, rule_definition: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Error Message</label><input type="text" className="form-input" value={editForm.error_message || ''} onChange={e => setEditForm(f => ({ ...f, error_message: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="form-input" value={editForm.priority || 50} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}