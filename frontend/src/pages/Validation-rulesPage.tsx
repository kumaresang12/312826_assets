import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_validation_rules, create_validation_rule, update_validation_rule, delete_validation_rule } from '../api-client';
import type { ValidationRuleResponse, ValidationRuleListParams, ValidationRuleCreateRequest, RuleType, Severity } from '../types';
import { RULE_TYPE_OPTIONS, SEVERITY_OPTIONS } from '../types';
export default function ValidationRulesPage() {
  const navigate = useNavigate();
  const [rules, setRules] = useState<ValidationRuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ValidationRuleListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ValidationRuleResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [form, setForm] = useState<ValidationRuleCreateRequest>({ name: '', rule_type: 'required', field_path: '', rule_config: {}, error_message: '', severity: 'error', is_active: true });
  const [configJson, setConfigJson] = useState('{}');
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async (params: ValidationRuleListParams) => {
    setLoading(true);
    try { const res = await list_validation_rules(params); setRules(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setProcessing('create');
    try { const config = JSON.parse(configJson); await create_validation_rule({ ...form, rule_config: config }); showToast('Rule created', 'success'); setShowModal(false); setForm({ name: '', rule_type: 'required', field_path: '', rule_config: {}, error_message: '', severity: 'error', is_active: true }); setConfigJson('{}'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setProcessing('edit');
    try { const config = JSON.parse(configJson); await update_validation_rule(editItem.id, { ...form, rule_config: config }); showToast('Rule updated', 'success'); setEditItem(null); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_validation_rule(id); showToast('Rule deleted', 'success'); loadData(filters); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleToggle = async (item: ValidationRuleResponse) => { try { await update_validation_rule(item.id, { is_active: !item.is_active }); loadData(filters); } catch (e) { showToast((e as Error).message, 'error'); } };
  const openEdit = (item: ValidationRuleResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', rule_type: item.rule_type, field_path: item.field_path, rule_config: item.rule_config, error_message: item.error_message, severity: item.severity, is_active: item.is_active }); setConfigJson(JSON.stringify(item.rule_config, null, 2)); };
  const columns: Column<ValidationRuleResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'rule_type', header: 'Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'field_path', header: 'Field Path' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`status-badge ${v === 'error' ? 'status-failed' : v === 'warning' ? 'status-pending' : 'status-processing'}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`status-badge ${v ? 'status-active' : 'status-inactive'}`}><span className="status-dot" />{v ? 'Active' : 'Inactive'}</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" title="View" onClick={() => navigate(`/validation-rules/${row.id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="action-btn" title="Toggle" onClick={() => handleToggle(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/></svg></button>
        <button className="action-btn" title="Edit" onClick={() => openEdit(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header"><h1>Validation Rules</h1><p>Configure data validation rules</p><div className="page-actions"><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Rule</button></div></div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search rules..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Rule Type</label><select className="input select" value={filters.rule_type || ''} onChange={e => setFilters({ ...filters, rule_type: e.target.value as RuleType || undefined, page: 1 })}><option value="">All Types</option>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Severity</label><select className="input select" value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as Severity || undefined, page: 1 })}><option value="">All</option>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
      </div>
      <DataTable data={rules} columns={columns} loading={loading} emptyMessage="No validation rules found." />
      {totalPages > 1 && <div className="pagination"><span className="pagination-info">Showing {rules.length} of {total}</span><div className="pagination-buttons"><button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button><button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button></div></div>}
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Rule' : 'Create Rule'}</h2><button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Rule Type</label><select className="input select" value={form.rule_type} onChange={e => setForm({ ...form, rule_type: e.target.value as RuleType })}>{RULE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Field Path</label><input className="input" value={form.field_path} onChange={e => setForm({ ...form, field_path: e.target.value })} placeholder="e.g., invoice.total" /></div>
              <div className="form-group"><label className="form-label required">Rule Config (JSON)</label><textarea className="input" style={{ minHeight: 100, fontFamily: 'monospace' }} value={configJson} onChange={e => setConfigJson(e.target.value)} /></div>
              <div className="form-group"><label className="form-label required">Error Message</label><input className="input" value={form.error_message} onChange={e => setForm({ ...form, error_message: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="input select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Active</label><label className="toggle-switch"><input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} /><span className="toggle-slider" /></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={processing !== null}>{processing ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}