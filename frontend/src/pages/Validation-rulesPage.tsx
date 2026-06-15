import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_validation_rules, create_validation_rule, get_validation_rule, update_validation_rule, delete_validation_rule } from '../api-client';
import type { ValidationRuleResponse, ValidationRuleCreateRequest, ValidationRuleListParams } from '../types';
import { VALIDATION_RULE_TYPE_OPTIONS, VALIDATION_SEVERITY_OPTIONS } from '../types';
export default function ValidationRulesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rules, setRules] = useState<ValidationRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<ValidationRuleResponse | null>(null);
  const [detailRule, setDetailRule] = useState<ValidationRuleResponse | null>(null);
  const [filters, setFilters] = useState<ValidationRuleListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [form, setForm] = useState<ValidationRuleCreateRequest>({
    name: '',
    description: null,
    rule_type: 'required',
    field_name: '',
    rule_config: {},
    error_message: '',
    severity: 'error',
    priority: 50,
    is_active: true,
  });
  const [ruleConfigStr, setRuleConfigStr] = useState('{}');
  const loadRules = async () => {
    setLoading(true);
    try {
      const res = await list_validation_rules(filters);
      setRules(res.items);
      setMeta(res.meta);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (ruleId: string) => {
    try {
      const rule = await get_validation_rule(ruleId);
      setDetailRule(rule);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailRule(null);
      loadRules();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditingRule(null);
    setForm({ name: '', description: null, rule_type: 'required', field_name: '', rule_config: {}, error_message: '', severity: 'error', priority: 50, is_active: true });
    setRuleConfigStr('{}');
    setShowModal(true);
  };
  const openEdit = (rule: ValidationRuleResponse) => {
    setEditingRule(rule);
    setForm({
      name: rule.name,
      description: rule.description,
      rule_type: rule.rule_type,
      field_name: rule.field_name,
      rule_config: rule.rule_config,
      error_message: rule.error_message,
      severity: rule.severity,
      priority: rule.priority,
      is_active: rule.is_active,
    });
    setRuleConfigStr(JSON.stringify(rule.rule_config, null, 2));
    setShowModal(true);
  };
  const handleCreate = async () => {
    try {
      const config = JSON.parse(ruleConfigStr);
      const rule = await create_validation_rule({ ...form, rule_config: config });
      setRules([rule, ...rules]);
      setShowModal(false);
      showToast('Rule created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingRule) return;
    try {
      const config = JSON.parse(ruleConfigStr);
      const updated = await update_validation_rule(editingRule.id, { ...form, rule_config: config });
      setRules(rules.map((r) => (r.id === updated.id ? updated : r)));
      if (detailRule?.id === updated.id) setDetailRule(updated);
      setShowModal(false);
      showToast('Rule updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (ruleId: string) => {
    if (!window.confirm('Delete this validation rule?')) return;
    try {
      await delete_validation_rule(ruleId);
      setRules(rules.filter((r) => r.id !== ruleId));
      if (detailRule?.id === ruleId) navigate('/validation-rules');
      showToast('Rule deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (rule: ValidationRuleResponse) => {
    try {
      const updated = await update_validation_rule(rule.id, { is_active: !rule.is_active });
      setRules(rules.map((r) => (r.id === updated.id ? updated : r)));
      showToast(`Rule ${updated.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ValidationRuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Type', render: (v) => <span className="pill pill-other">{String(v)}</span> },
    { key: 'field_name', header: 'Field' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${v === 'error' ? 'pill-error' : 'pill-warning'}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority' },
    {
      key: 'is_active',
      header: 'Active',
      render: (v, row) => (
        <button
          className={`btn btn-sm ${v ? 'btn-success' : 'btn-secondary'}`}
          onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }}
        >
          {v ? 'Active' : 'Inactive'}
        </button>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (detailRule) {
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/validation-rules')}>← Back to Validation Rules</button>
        <div className="page-header">
          <div>
            <h1 className="page-title">{detailRule.name}</h1>
            <p className="page-subtitle">Validation Rule Details</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => openEdit(detailRule)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailRule.id)}>🗑️ Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{detailRule.name}</span></div>
            <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{detailRule.description || '—'}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{detailRule.rule_type}</span></div>
            <div className="detail-row"><span className="detail-label">Field</span><span className="detail-value">{detailRule.field_name}</span></div>
            <div className="detail-row"><span className="detail-label">Severity</span><span className="detail-value"><span className={`pill ${detailRule.severity === 'error' ? 'pill-error' : 'pill-warning'}`}>{detailRule.severity}</span></span></div>
            <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value">{detailRule.priority}</span></div>
            <div className="detail-row"><span className="detail-label">Active</span><span className="detail-value">{detailRule.is_active ? 'Yes' : 'No'}</span></div>
            <div className="detail-row"><span className="detail-label">Error Message</span><span className="detail-value">{detailRule.error_message}</span></div>
            <div className="detail-row"><span className="detail-label">Config</span><pre className="json-preview">{JSON.stringify(detailRule.rule_config, null, 2)}</pre></div>
          </div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Rule</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label required">Type</label><select className="select" value={form.rule_type} onChange={(e) => setForm({ ...form, rule_type: e.target.value as typeof form.rule_type })}>{VALIDATION_RULE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Field Name</label><input className="input" value={form.field_name} onChange={(e) => setForm({ ...form, field_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Config (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace' }} value={ruleConfigStr} onChange={(e) => setRuleConfigStr(e.target.value)} /></div>
                <div className="form-group"><label className="form-label required">Error Message</label><input className="input" value={form.error_message} onChange={(e) => setForm({ ...form, error_message: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Severity</label><select className="select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as typeof form.severity })}>{VALIDATION_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><input type="number" className="input" min={1} max={100} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Validation Rules</h1><p className="page-subtitle">Configure data validation rules</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Rule</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input className="input search-input" placeholder="Search rules..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
            <select className="select filter-select" value={filters.rule_type || ''} onChange={(e) => setFilters({ ...filters, rule_type: e.target.value as ValidationRuleListParams['rule_type'] || undefined, page: 1 })}>
              <option value="">All Types</option>
              {VALIDATION_RULE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="select filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <DataTable data={rules} columns={columns} loading={loading} onRowClick={(row) => navigate(`/validation-rules/${row.id}`)} />
          {meta.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {meta.page} of {meta.total_pages}</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingRule ? 'Edit Rule' : 'Create Rule'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="select" value={form.rule_type} onChange={(e) => setForm({ ...form, rule_type: e.target.value as typeof form.rule_type })}>{VALIDATION_RULE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Field Name</label><input className="input" value={form.field_name} onChange={(e) => setForm({ ...form, field_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Config (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace' }} value={ruleConfigStr} onChange={(e) => setRuleConfigStr(e.target.value)} /></div>
              <div className="form-group"><label className="form-label required">Error Message</label><input className="input" value={form.error_message} onChange={(e) => setForm({ ...form, error_message: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as typeof form.severity })}>{VALIDATION_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="input" min={1} max={100} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editingRule ? handleUpdate : handleCreate}>{editingRule ? 'Save' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}