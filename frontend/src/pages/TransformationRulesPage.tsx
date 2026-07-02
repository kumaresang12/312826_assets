import { useState, useEffect } from 'react';
import { list_transformation_rules, create_transformation_rule, update_transformation_rule, delete_transformation_rule, list_pipelines } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TRANSFORMATION_TYPE_OPTIONS, TARGET_COLLECTION_OPTIONS } from '../types';
import type { TransformationRuleResponse, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams, PipelineResponse, TransformationType, TargetCollection } from '../types';
export default function TransformationRulesPage() {
  const [rules, setRules] = useState<TransformationRuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [filters, setFilters] = useState<TransformationRuleListParams>({
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editRule, setEditRule] = useState<TransformationRuleResponse | null>(null);
  const [form, setForm] = useState<TransformationRuleCreate>({
    pipeline_id: '',
    source_field: '',
    target_field: '',
    transformation_type: 'direct_map',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadPipelines = async () => {
    try {
      const data = await list_pipelines({ page_size: 100 });
      setPipelines(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: TransformationRuleListParams) => {
    setLoading(true);
    try {
      const data = await list_transformation_rules(params);
      setRules(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPipelines();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditRule(null);
    setForm({
      pipeline_id: pipelines[0]?.id || '',
      source_field: '',
      target_field: '',
      transformation_type: 'direct_map',
      is_active: true,
    });
    setShowModal(true);
  };
  const openEdit = (r: TransformationRuleResponse) => {
    setEditRule(r);
    setForm({
      pipeline_id: r.pipeline_id,
      source_table: r.source_table || undefined,
      source_field: r.source_field,
      target_collection: r.target_collection || undefined,
      target_field: r.target_field,
      transformation_type: r.transformation_type,
      transformation_expression: r.transformation_expression,
      default_value: r.default_value,
      is_active: r.is_active,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editRule) {
        const updateData: TransformationRuleUpdate = {
          source_table: form.source_table,
          source_field: form.source_field,
          target_field: form.target_field,
          transformation_type: form.transformation_type,
          transformation_expression: form.transformation_expression,
          default_value: form.default_value,
          is_active: form.is_active,
        };
        const updated = await update_transformation_rule(editRule.id, updateData);
        setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setToast('Rule updated');
      } else {
        const created = await create_transformation_rule(form);
        setRules((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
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
      await delete_transformation_rule(id);
      setRules((prev) => prev.filter((r) => r.id !== id));
      setTotal((t) => t - 1);
      setToast('Rule deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggle = async (r: TransformationRuleResponse) => {
    setToggleLoading(r.id);
    try {
      const updated = await update_transformation_rule(r.id, { is_active: !r.is_active });
      setRules((prev) => prev.map((rule) => (rule.id === updated.id ? updated : rule)));
      setToast(updated.is_active ? 'Rule activated' : 'Rule deactivated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggleLoading(null);
    }
  };
  const columns: Column<TransformationRuleResponse>[] = [
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'source_field', header: 'Source Field' },
    { key: 'target_field', header: 'Target Field' },
    { key: 'transformation_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    {
      key: 'is_active',
      header: 'Active',
      render: (v, row) => (
        <div
          className={`toggle-switch ${v ? 'active' : ''}`}
          onClick={() => handleToggle(row)}
          style={{ opacity: toggleLoading === row.id ? 0.5 : 1 }}
        />
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transformation Rules</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate} disabled={pipelines.length === 0}>+ Add Rule</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Pipeline</label>
              <select className="filter-select" value={filters.pipeline_id || ''} onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}>
                <option value="">All</option>
                {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Source Table</label>
              <input className="filter-input" placeholder="Search..." value={filters.source_table || ''} onChange={(e) => setFilters({ ...filters, source_table: e.target.value || undefined, page: 1 })} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Target Collection</label>
              <select className="filter-select" value={filters.target_collection || ''} onChange={(e) => setFilters({ ...filters, target_collection: e.target.value as TargetCollection || undefined, page: 1 })}>
                <option value="">All</option>
                {TARGET_COLLECTION_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Active</label>
              <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          <DataTable data={rules} columns={columns} loading={loading} emptyMessage="No transformation rules found" />
          {total > 0 && (
            <div className="pagination">
              <span className="pagination-info">Showing {rules.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editRule ? 'Edit Rule' : 'Create Rule'}</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Pipeline</label>
                <select className="form-select" value={form.pipeline_id} onChange={(e) => setForm({ ...form, pipeline_id: e.target.value })} disabled={!!editRule}>
                  {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Table</label>
                <input className="form-input" value={form.source_table || ''} onChange={(e) => setForm({ ...form, source_table: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Source Field</label>
                <input className="form-input" value={form.source_field} onChange={(e) => setForm({ ...form, source_field: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Collection</label>
                <select className="form-select" value={form.target_collection || ''} onChange={(e) => setForm({ ...form, target_collection: e.target.value as TargetCollection || undefined })}>
                  <option value="">None</option>
                  {TARGET_COLLECTION_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Field</label>
                <input className="form-input" value={form.target_field} onChange={(e) => setForm({ ...form, target_field: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Transformation Type</label>
                <select className="form-select" value={form.transformation_type} onChange={(e) => setForm({ ...form, transformation_type: e.target.value as TransformationType })}>
                  {TRANSFORMATION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              {form.transformation_type === 'custom_expression' && (
                <div className="form-group">
                  <label className="form-label required">Expression</label>
                  <textarea className="form-textarea" value={form.transformation_expression || ''} onChange={(e) => setForm({ ...form, transformation_expression: e.target.value || null })} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Default Value</label>
                <input className="form-input" value={form.default_value || ''} onChange={(e) => setForm({ ...form, default_value: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.pipeline_id || !form.source_field || !form.target_field}>
                {saving ? 'Saving...' : editRule ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}