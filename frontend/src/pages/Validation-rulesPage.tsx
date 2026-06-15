import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_validation_rules, create_validation_rule, update_validation_rule, delete_validation_rule } from '../api-client';
import type { ValidationRuleResponse, ValidationRuleCreateRequest, ValidationRuleUpdateRequest, ValidationRuleListParams } from '../types';
import { RULE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationRulesPage() {
  const navigate = useNavigate();
  const [rules, setRules] = useState<ValidationRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ValidationRuleListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<ValidationRuleResponse | null>(null);
  const [form, setForm] = useState<ValidationRuleCreateRequest>({ name: '', rule_type: 'required', field_name: '', rule_definition: {}, error_message: '', priority: 50, is_active: true });
  const [editForm, setEditForm] = useState<ValidationRuleUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_validation_rules(filters);
      setRules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleCreate = async () => {
    if (!form.name || !form.field_name || !form.error_message) return;
    setSubmitting(true);
    try {
      await create_validation_rule(form);
      showToast('success', 'Rule created');
      setShowCreate(false);
      setForm({ name: '', rule_type: 'required', field_name: '', rule_definition: {}, error_message: '', priority: 50, is_active: true });
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await update_validation_rule(selected.id, editForm);
      showToast('success', 'Rule updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (rule: ValidationRuleResponse) => {
    if (!window.confirm(`Delete "${rule.name}"?`)) return;
    try {
      await delete_validation_rule(rule.id);
      showToast('success', 'Rule deleted');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const handleToggle = async (rule: ValidationRuleResponse) => {
    try {
      await update_validation_rule(rule.id, { is_active: !rule.is_active });
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const openEdit = (rule: ValidationRuleResponse) => {
    setSelected(rule);
    setEditForm({ name: rule.name, description: rule.description, rule_type: rule.rule_type, field_name: rule.field_name, rule_definition: rule.rule_definition, error_message: rule.error_message, priority: rule.priority, is_active: rule.is_active });
    setShowEdit(true);
  };
  const columns: Column<ValidationRuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Type', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'field_name', header: 'Field' },
    { key: 'priority', header: 'Priority' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={e => { e.stopPropagation(); handleToggle(row); }} />
    )},
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/validation-rules/${row.id}`)} title="View">👁</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Validation Rules</h1><p className="page-subtitle">{total} rules</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={loadData}>🔄</button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Rule</button>
        </div>
      </div>
      <div className="filters-bar">
        <input type="text" className="input input-search" placeholder="Search rules..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
        <select className="select" value={filters.rule_type || ''} onChange={e => setFilters(f => ({ ...f, rule_type: e.target.value as ValidationRuleListParams['rule_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <DataTable data={rules} columns={columns} loading={loading} emptyMessage="No validation rules. Add your first rule." onRowClick={row => navigate(`/validation-rules/${row.id}`)} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create Validation Rule</h3><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Type<span className="required">*</span></label><select className="form-select" value={form.rule_type} onChange={e => setForm(f => ({ ...f, rule_type: e.target.value as typeof form.rule_type }))}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Field Name<span className="required">*</span></label><input type="text" className="form-input" value={form.field_name} onChange={e => setForm(f => ({ ...f, field_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Definition (JSON)<span className="required">*</span></label><textarea className="form-textarea monospace" value={JSON.stringify(form.rule_definition, null, 2)} onChange={e => { try { setForm(f => ({ ...f, rule_definition: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Error Message<span className="required">*</span></label><input type="text" className="form-input" value={form.error_message} onChange={e => setForm(f => ({ ...f, error_message: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="form-input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} min={1} max={100} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.field_name || !form.error_message}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEdit && selected && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Rule</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Type</label><select className="form-select" value={editForm.rule_type || ''} onChange={e => setEditForm(f => ({ ...f, rule_type: e.target.value as typeof editForm.rule_type }))}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Field Name</label><input type="text" className="form-input" value={editForm.field_name || ''} onChange={e => setEditForm(f => ({ ...f, field_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Definition (JSON)</label><textarea className="form-textarea monospace" value={JSON.stringify(editForm.rule_definition || {}, null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, rule_definition: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Error Message</label><input type="text" className="form-input" value={editForm.error_message || ''} onChange={e => setEditForm(f => ({ ...f, error_message: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="form-input" value={editForm.priority || 50} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} min={1} max={100} /></div>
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