import { useState, useEffect } from 'react';
import { list_transformation_rules, list_pipelines, create_transformation_rule, update_transformation_rule, delete_transformation_rule } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { RULE_TYPE_OPTIONS } from '../types';
import type { TransformationRule, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams, Pipeline, RuleType } from '../types';
export default function TransformationRulesPage() {
  const [rules, setRules] = useState<TransformationRule[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransformationRuleListParams>({ pipeline_id: undefined, rule_type: undefined, is_active: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<TransformationRule | null>(null);
  const [createForm, setCreateForm] = useState<TransformationRuleCreate>({ pipeline_id: '', name: '', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: null, is_active: true, execution_order: 0 });
  const [editForm, setEditForm] = useState<TransformationRuleUpdate>({});
  useEffect(() => {
    const loadPipelines = async () => {
      try {
        const res = await list_pipelines({ page_size: 100 });
        setPipelines(res.items);
      } catch (_) {}
    };
    loadPipelines();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_transformation_rules({ ...filters, page, page_size: 20 });
        setRules(res.items);
        setTotal(res.total);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCreate = async () => {
    try {
      await create_transformation_rule(createForm);
      setShowCreateModal(false);
      setCreateForm({ pipeline_id: '', name: '', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: null, is_active: true, execution_order: 0 });
      setPage(1);
      const res = await list_transformation_rules({ ...filters, page: 1, page_size: 20 });
      setRules(res.items);
      setTotal(res.total);
      showToast('Rule created');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (r: TransformationRule) => {
    setEditItem(r);
    setEditForm({ name: r.name, source_field: r.source_field, target_field: r.target_field, transformation_expression: r.transformation_expression, is_active: r.is_active, execution_order: r.execution_order });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!editItem) return;
    try {
      const updated = await update_transformation_rule(editItem.id, editForm);
      setRules(prev => prev.map(r => r.id === editItem.id ? updated : r));
      setShowEditModal(false);
      setEditItem(null);
      showToast('Rule updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this rule?')) return;
    try {
      await delete_transformation_rule(id);
      setRules(prev => prev.filter(r => r.id !== id));
      showToast('Rule deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleToggleActive = async (r: TransformationRule) => {
    try {
      const updated = await update_transformation_rule(r.id, { is_active: !r.is_active });
      setRules(prev => prev.map(rule => rule.id === r.id ? updated : rule));
      showToast(updated.is_active ? 'Rule activated' : 'Rule deactivated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const columns: Column<TransformationRule>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Type' },
    { key: 'source_field', header: 'Source Field' },
    { key: 'target_field', header: 'Target Field' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <button className={`pill ${v ? 'pill-green' : 'pill-gray'}`} onClick={() => handleToggleActive(row)} style={{ cursor: 'pointer', border: 'none' }}>
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'execution_order', header: 'Order' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transformation Rules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Create Rule</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.pipeline_id || ''} onChange={e => setFilters(f => ({ ...f, pipeline_id: e.target.value || undefined }))}>
          <option value="">All Pipelines</option>
          {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.rule_type || ''} onChange={e => setFilters(f => ({ ...f, rule_type: (e.target.value as RuleType) || undefined }))}>
          <option value="">All Types</option>
          {RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable data={rules} columns={columns} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )} />
            {total > 20 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-sm btn-secondary" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Transformation Rule</h2><button className="icon-btn" onClick={() => setShowCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Pipeline *</label><select className="form-select" value={createForm.pipeline_id} onChange={e => setCreateForm(f => ({ ...f, pipeline_id: e.target.value }))}><option value="">Select pipeline</option>{pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Type *</label><select className="form-select" value={createForm.rule_type} onChange={e => setCreateForm(f => ({ ...f, rule_type: e.target.value as RuleType }))}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Source Field *</label><input className="form-input" value={createForm.source_field} onChange={e => setCreateForm(f => ({ ...f, source_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Field *</label><input className="form-input" value={createForm.target_field} onChange={e => setCreateForm(f => ({ ...f, target_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Expression</label><textarea className="form-textarea" value={createForm.transformation_expression || ''} onChange={e => setCreateForm(f => ({ ...f, transformation_expression: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Order</label><input className="form-input" type="number" value={createForm.execution_order} onChange={e => setCreateForm(f => ({ ...f, execution_order: Number(e.target.value) }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={createForm.is_active} onChange={e => setCreateForm(f => ({ ...f, is_active: e.target.checked }))} /><label>Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.pipeline_id || !createForm.name || !createForm.source_field || !createForm.target_field}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Transformation Rule</h2><button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Source Field</label><input className="form-input" value={editForm.source_field || ''} onChange={e => setEditForm(f => ({ ...f, source_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Field</label><input className="form-input" value={editForm.target_field || ''} onChange={e => setEditForm(f => ({ ...f, target_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Expression</label><textarea className="form-textarea" value={editForm.transformation_expression || ''} onChange={e => setEditForm(f => ({ ...f, transformation_expression: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Order</label><input className="form-input" type="number" value={editForm.execution_order ?? 0} onChange={e => setEditForm(f => ({ ...f, execution_order: Number(e.target.value) }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} /><label>Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}