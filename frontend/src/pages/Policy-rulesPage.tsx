import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_policy_rules, create_policy_rule, update_policy_rule, delete_policy_rule } from '../api-client';
import type { PolicyRuleResponse, PolicyRuleCreate, PolicyRuleUpdate, PolicyRuleListParams, PolicyCategory, RuleType, Action } from '../types';
import { POLICY_CATEGORY_OPTIONS, RULE_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
const actionColors: Record<string, string> = {
  require_approval: 'pill-yellow', auto_reject: 'pill-red',
  require_justification: 'pill-orange', flag_warning: 'pill-gray'
};
export default function PolicyRulesPage() {
  const [rules, setRules] = useState<PolicyRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyRuleListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<PolicyRuleResponse | null>(null);
  const [form, setForm] = useState<PolicyRuleCreate>({
    code: '', name: '', category: 'meals', rule_type: 'amount_threshold', threshold_value: 0, action: 'require_approval', priority: 50, is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  async function loadData() {
    setLoading(true);
    try {
      const res = await list_policy_rules({ ...filters, page, page_size: 20 });
      setRules(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  function openCreate() {
    setEditingRule(null);
    setForm({ code: '', name: '', category: 'meals', rule_type: 'amount_threshold', threshold_value: 0, action: 'require_approval', priority: 50, is_active: true });
    setShowModal(true);
  }
  function openEdit(rule: PolicyRuleResponse) {
    setEditingRule(rule);
    setForm({
      code: rule.code,
      name: rule.name,
      description: rule.description,
      category: rule.category,
      rule_type: rule.rule_type,
      threshold_value: rule.threshold_value,
      action: rule.action,
      priority: rule.priority,
      is_active: rule.is_active
    });
    setShowModal(true);
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingRule) {
        const updateData: PolicyRuleUpdate = {
          name: form.name,
          description: form.description,
          category: form.category,
          rule_type: form.rule_type,
          threshold_value: form.threshold_value,
          action: form.action,
          priority: form.priority,
          is_active: form.is_active
        };
        const updated = await update_policy_rule(editingRule.id, updateData);
        setRules(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Rule updated');
      } else {
        const created = await create_policy_rule(form);
        setRules(prev => [created, ...prev]);
        setToast('Rule created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  }
  async function handleDelete(id: string) {
    if (!window.confirm('Delete this rule?')) return;
    try {
      await delete_policy_rule(id);
      setRules(prev => prev.filter(r => r.id !== id));
      setToast('Rule deleted');
    } catch (e) { setToast((e as Error).message); }
  }
  async function handleToggleActive(rule: PolicyRuleResponse) {
    setToggling(rule.id);
    try {
      const updated = await update_policy_rule(rule.id, { is_active: !rule.is_active });
      setRules(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast(updated.is_active ? 'Rule activated' : 'Rule deactivated');
    } catch (e) { setToast((e as Error).message); }
    finally { setToggling(null); }
  }
  const columns: Column<PolicyRuleResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category' },
    { key: 'rule_type', header: 'Type', render: v => String(v).replace(/_/g, ' ') },
    { key: 'threshold_value', header: 'Threshold', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'action', header: 'Action', render: v => <span className={`pill ${actionColors[v as string] || 'pill-gray'}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'priority', header: 'Priority' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  if (loading && rules.length === 0) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policy Rules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Rule</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Category</label>
            <select value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as PolicyCategory || undefined }))}>
              <option value="">All</option>
              {POLICY_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        {rules.length === 0 ? (
          <div className="empty-state">
            <p>No rules configured.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Rule</button>
          </div>
        ) : (
          <>
            <DataTable data={rules} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => handleToggleActive(row)} disabled={toggling === row.id}>
                  {toggling === row.id ? '...' : (row.is_active ? 'Deactivate' : 'Activate')}
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRule ? 'Edit Rule' : 'New Rule'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Code *</label>
                  <input type="text" required maxLength={20} value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} disabled={!!editingRule} />
                </div>
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" required maxLength={200} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea maxLength={500} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as PolicyCategory }))}>
                    {POLICY_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Rule Type *</label>
                  <select required value={form.rule_type} onChange={e => setForm(f => ({ ...f, rule_type: e.target.value as RuleType }))}>
                    {RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Threshold Value *</label>
                  <input type="number" required min="0" step="0.01" value={form.threshold_value} onChange={e => setForm(f => ({ ...f, threshold_value: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Action *</label>
                  <select required value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value as Action }))}>
                    {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <input type="number" min={1} max={100} value={form.priority ?? 50} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingRule ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}