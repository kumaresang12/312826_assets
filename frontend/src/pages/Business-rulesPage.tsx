import { useState, useEffect } from 'react';
import { list_business_rules, create_business_rule, update_business_rule, delete_business_rule } from '../api-client';
import type { BusinessRuleResponse, BusinessRuleCreate, BusinessRuleUpdate, BusinessRuleListParams } from '../types';
import { RULE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function BusinessRulesPage() {
  const [rules, setRules] = useState<BusinessRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BusinessRuleListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<BusinessRuleResponse | null>(null);
  const [form, setForm] = useState<BusinessRuleCreate>({
    name: '', description: null, rule_type: 'approval_threshold', condition: '', action: '', priority: 50, is_active: true
  });
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = async (params: BusinessRuleListParams) => {
    setLoading(true);
    try {
      const data = await list_business_rules(params);
      setRules(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreate = () => {
    setEditingRule(null);
    setForm({ name: '', description: null, rule_type: 'approval_threshold', condition: '', action: '', priority: 50, is_active: true });
    setShowModal(true);
  };

  const openEdit = (rule: BusinessRuleResponse) => {
    setEditingRule(rule);
    setForm({
      name: rule.name,
      description: rule.description,
      rule_type: rule.rule_type,
      condition: rule.condition,
      action: rule.action,
      priority: rule.priority,
      is_active: rule.is_active
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingRule) {
        const updateData: BusinessRuleUpdate = { ...form };
        const updated = await update_business_rule(editingRule.id, updateData);
        setRules(r => r.map(rule => rule.id === editingRule.id ? updated : rule));
        setToast('Rule updated');
      } else {
        const created = await create_business_rule(form);
        setRules(r => [...r, created]);
        setToast('Rule created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this rule?')) return;
    try {
      await delete_business_rule(id);
      setRules(r => r.filter(rule => rule.id !== id));
      setToast('Rule deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleToggleActive = async (rule: BusinessRuleResponse) => {
    setToggling(rule.id);
    try {
      const updated = await update_business_rule(rule.id, { is_active: !rule.is_active });
      setRules(r => r.map(rl => rl.id === rule.id ? updated : rl));
      setToast(`Rule ${updated.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const getRuleTypePill = (type: string) => {
    const map: Record<string, string> = {
      approval_threshold: 'pill-green', routing: 'pill-blue', sla: 'pill-orange', validation: 'pill-yellow'
    };
    return <span className={`pill ${map[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US');

  const columns: Column<BusinessRuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Type', render: v => getRuleTypePill(v as string) },
    { key: 'priority', header: 'Priority' },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <button
        className={`pill ${v ? 'pill-green' : 'pill-gray'}`}
        style={{ cursor: 'pointer', border: 'none' }}
        onClick={e => { e.stopPropagation(); handleToggleActive(row); }}
        disabled={toggling === row.id}
      >
        {toggling === row.id ? '...' : v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Business Rules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Rule</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            value={filters.rule_type || ''}
            onChange={e => setFilters(f => ({ ...f, rule_type: e.target.value as BusinessRuleListParams['rule_type'] || undefined }))}
          >
            <option value="">All</option>
            {RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.is_active === undefined ? '' : String(filters.is_active)}
            onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading rules...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : (
          <DataTable
            data={rules}
            columns={columns}
            actions={row => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingRule ? 'Edit Rule' : 'Create Rule'}</span>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Rule Type</label>
                  <select className="form-input" value={form.rule_type} onChange={e => setForm(f => ({ ...f, rule_type: e.target.value as BusinessRuleCreate['rule_type'] }))}>
                    {RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority (1-100)</label>
                  <input
                    className="form-input"
                    type="number"
                    min={1}
                    max={100}
                    value={form.priority ?? 50}
                    onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Condition</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={form.condition}
                  onChange={e => setForm(f => ({ ...f, condition: e.target.value }))}
                  placeholder="e.g., loan_amount > 50000 AND credit_score < 650"
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Action</label>
                <input
                  className="form-input"
                  value={form.action}
                  onChange={e => setForm(f => ({ ...f, action: e.target.value }))}
                  placeholder="e.g., require_dual_review"
                />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.is_active ?? true}
                    onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                  />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving || !form.name || !form.condition || !form.action}
              >
                {saving ? 'Saving...' : editingRule ? 'Save' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}