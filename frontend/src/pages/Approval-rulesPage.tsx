import { useState, useEffect } from 'react';
import { list_approval_rules, create_approval_rule, update_approval_rule, delete_approval_rule } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApprovalRuleResponse, ApprovalRuleListParams, CreateApprovalRuleRequest, UpdateApprovalRuleRequest, Category, ApprovalLevel } from '../types';
import { CATEGORY_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types';

const categoryPill = (c: Category) => {
  const m: Record<Category, string> = { PRODUCTIVITY: 'pill-blue', DEVELOPMENT: 'pill-purple', SECURITY: 'pill-red', DESIGN: 'pill-pink', COMMUNICATION: 'pill-teal', OTHER: 'pill-gray' };
  return <span className={`pill ${m[c]}`}>{c}</span>;
};

export default function ApprovalRulesPage() {
  const [rules, setRules] = useState<ApprovalRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<ApprovalRuleListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRule, setEditRule] = useState<ApprovalRuleResponse | null>(null);
  const [form, setForm] = useState<CreateApprovalRuleRequest>({ category: 'PRODUCTIVITY', cost_threshold: 0, required_levels: ['L1'], active: true });
  const [saving, setSaving] = useState(false);

  const loadRules = async (p: ApprovalRuleListParams) => {
    setLoading(true);
    try {
      const res = await list_approval_rules(p);
      setRules(res.items);
      setTotal(res.total);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRules(filters); }, [filters]);

  const handleCreate = () => {
    setEditRule(null);
    setForm({ category: 'PRODUCTIVITY', cost_threshold: 0, required_levels: ['L1'], active: true });
    setModalOpen(true);
  };

  const handleEdit = (rule: ApprovalRuleResponse) => {
    setEditRule(rule);
    setForm({ category: rule.category, cost_threshold: rule.cost_threshold, required_levels: rule.required_levels, active: rule.active });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this rule?')) return;
    try {
      await delete_approval_rule(id);
      setRules(rules.filter(r => r.id !== id));
      setToast('Rule deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editRule) {
        const updateData: UpdateApprovalRuleRequest = { cost_threshold: form.cost_threshold, required_levels: form.required_levels, active: form.active };
        const updated = await update_approval_rule(editRule.id, updateData);
        setRules(rules.map(r => r.id === editRule.id ? updated : r));
        setToast('Rule updated');
      } else {
        const created = await create_approval_rule(form);
        setRules([created, ...rules]);
        setToast('Rule created');
      }
      setModalOpen(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleLevelChange = (level: ApprovalLevel, checked: boolean) => {
    if (checked) {
      setForm({ ...form, required_levels: [...form.required_levels, level] });
    } else {
      setForm({ ...form, required_levels: form.required_levels.filter(l => l !== level) });
    }
  };

  const columns: Column<ApprovalRuleResponse>[] = [
    { key: 'category', header: 'Category', render: (_, row) => categoryPill(row.category) },
    { key: 'cost_threshold', header: 'Cost Threshold', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'required_levels', header: 'Required Levels', render: (_, row) => row.required_levels.join(', ') },
    { key: 'active', header: 'Status', render: (_, row) => (
      <span><span className={`dot ${row.active ? 'dot-green' : 'dot-gray'}`}></span>{row.active ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Approval Rules</h2>
          <button className="btn btn-primary" onClick={handleCreate}>+ Add Rule</button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label>Category</label>
              <select value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as Category || undefined })}>
                <option value="">All</option>
                {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select value={filters.active === undefined ? '' : String(filters.active)} onChange={e => setFilters({ ...filters, active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          <DataTable data={rules} columns={columns} loading={loading} emptyMessage="No approval rules found." />
          <div className="pagination">
            <div className="pagination-info">Total: {total} rules</div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRule ? 'Edit Rule' : 'Create Rule'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editRule && (
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>
                      {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Cost Threshold ($) *</label>
                  <input type="number" className="form-input" value={form.cost_threshold} onChange={e => setForm({ ...form, cost_threshold: Number(e.target.value) })} required min={0} max={999999.99} step={0.01} />
                </div>
                <div className="form-group">
                  <label className="form-label">Required Approval Levels *</label>
                  <div className="checkbox-group">
                    {APPROVAL_LEVEL_OPTIONS.map(l => (
                      <label key={l} className="checkbox-item">
                        <input type="checkbox" checked={form.required_levels.includes(l)} onChange={e => handleLevelChange(l, e.target.checked)} />
                        {l}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || form.required_levels.length === 0}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}