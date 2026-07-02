import { useState, useEffect } from 'react';
import { list_transformation_rules, create_transformation_rule, update_transformation_rule, delete_transformation_rule } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TransformationRule, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams } from '../types';
import { COLLECTION_OPTIONS, RULE_TYPE_OPTIONS } from '../types';
const ruleTypeLabels: Record<string, string> = { field_mapping: 'Field Mapping', type_conversion: 'Type Conversion', denormalization: 'Denormalization', embedding: 'Embedding', aggregation: 'Aggregation' };
export default function TransformationRulesPage() {
  const [items, setItems] = useState<TransformationRule[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransformationRuleListParams>({ collection: '', rule_type: '', is_active: '', search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TransformationRule | null>(null);
  const [form, setForm] = useState<TransformationRuleCreate>({ name: '', description: '', target_collection: 'customers', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: '', priority: 50, is_active: true });
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: TransformationRuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_transformation_rules(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', target_collection: 'customers', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: '', priority: 50, is_active: true });
    setModalOpen(true);
  };
  const openEdit = (item: TransformationRule) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', target_collection: item.target_collection, rule_type: item.rule_type, source_field: item.source_field, target_field: item.target_field, transformation_expression: item.transformation_expression || '', priority: item.priority, is_active: item.is_active });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: TransformationRuleUpdate = { name: form.name, description: form.description || null, source_field: form.source_field, target_field: form.target_field, transformation_expression: form.transformation_expression || null, priority: form.priority, is_active: form.is_active };
        const updated = await update_transformation_rule(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Rule updated');
      } else {
        const created = await create_transformation_rule({ ...form, description: form.description || null, transformation_expression: form.transformation_expression || null });
        setItems([created, ...items]);
        setTotal(total + 1);
        setToast('Rule created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TransformationRule) => {
    if (!window.confirm(`Delete rule "${item.name}"?`)) return;
    try {
      await delete_transformation_rule(item.id);
      setItems(items.filter(i => i.id !== item.id));
      setTotal(total - 1);
      setToast('Rule deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (item: TransformationRule) => {
    setToggling(item.id);
    try {
      const updated = await update_transformation_rule(item.id, { is_active: !item.is_active });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setToast(updated.is_active ? 'Rule activated' : 'Rule deactivated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggling(null);
    }
  };
  const columns: Column<TransformationRule>[] = [
    { key: 'name', header: 'Name' },
    { key: 'target_collection', header: 'Collection' },
    { key: 'rule_type', header: 'Type', render: v => ruleTypeLabels[v as string] || v },
    { key: 'source_field', header: 'Source Field' },
    { key: 'target_field', header: 'Target Field' },
    { key: 'priority', header: 'Priority' },
    { key: 'is_active', header: 'Active', render: (v, row) => <div className={`toggle ${v ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }} style={{ opacity: toggling === row.id ? 0.5 : 1 }} /> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transformation Rules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Rule</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search rules..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.collection} onChange={e => setFilters({ ...filters, collection: e.target.value, page: 1 })}>
            <option value="">All Collections</option>
            {COLLECTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <select className="filter-select" value={filters.rule_type} onChange={e => setFilters({ ...filters, rule_type: e.target.value, page: 1 })}>
            <option value="">All Types</option>
            {RULE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{ruleTypeLabels[o]}</option>)}
          </select>
          <select className="filter-select" value={filters.is_active} onChange={e => setFilters({ ...filters, is_active: e.target.value, page: 1 })}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable data={items} columns={columns} actions={row => (
              <div className="actions">
                <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
            {total > 0 && <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Showing {items.length} of {total} rules</div>}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Rule' : 'Create Rule'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Collection</label>
                  {editItem ? (
                    <input type="text" className="form-input read-only" value={form.target_collection} readOnly />
                  ) : (
                    <select className="form-select" value={form.target_collection} onChange={e => setForm({ ...form, target_collection: e.target.value as typeof form.target_collection })} required>
                      {COLLECTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label required">Rule Type</label>
                  {editItem ? (
                    <input type="text" className="form-input read-only" value={ruleTypeLabels[form.rule_type] || form.rule_type} readOnly />
                  ) : (
                    <select className="form-select" value={form.rule_type} onChange={e => setForm({ ...form, rule_type: e.target.value as typeof form.rule_type })} required>
                      {RULE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{ruleTypeLabels[o]}</option>)}
                    </select>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label required">Source Field</label>
                  <input type="text" className="form-input" value={form.source_field} onChange={e => setForm({ ...form, source_field: e.target.value })} required maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Field</label>
                  <input type="text" className="form-input" value={form.target_field} onChange={e => setForm({ ...form, target_field: e.target.value })} required maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label">Transformation Expression</label>
                  <textarea className="form-textarea" value={form.transformation_expression || ''} onChange={e => setForm({ ...form, transformation_expression: e.target.value })} placeholder="e.g., UPPER(source_field)" maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority (1-100)</label>
                  <input type="number" className="form-input" value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })} required min={1} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    <span>Active</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}