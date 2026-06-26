import { useState, useEffect } from 'react';
import { list_audits, list_modules, create_audit, update_audit, delete_audit } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditResponse, AuditCreate, AuditUpdate, AuditListParams, ModuleResponse, AuditType, AuditResult } from '../types';
import { AUDIT_TYPE_OPTIONS, AUDIT_RESULT_OPTIONS } from '../types';
const resultPillClass = (r: AuditResult) => {
  const map: Record<AuditResult, string> = { pending: 'pill-yellow', passed: 'pill-green', failed: 'pill-red' };
  return map[r] || 'pill-gray';
};
export default function AuditsPage() {
  const [audits, setAudits] = useState<AuditResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditListParams>({ sort_by: 'audit_date', order: 'desc', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingAudit, setEditingAudit] = useState<AuditResponse | null>(null);
  const [form, setForm] = useState<AuditCreate>({ module_id: '', audit_type: 'security_scan', audit_date: '' });
  const [editForm, setEditForm] = useState<AuditUpdate>({});
  const loadData = async (params: AuditListParams) => {
    setLoading(true);
    try {
      const [res, mods] = await Promise.all([list_audits(params), list_modules({ page_size: 100 })]);
      setAudits(res.items);
      setTotal(res.total);
      setModules(mods.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSort = (key: string) => {
    setFilters((f) => ({ ...f, sort_by: key as AuditListParams['sort_by'], order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc' }));
  };
  const handleCreate = async () => {
    try {
      await create_audit(form);
      setShowModal(false);
      setForm({ module_id: '', audit_type: 'security_scan', audit_date: '' });
      setToast('Audit created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingAudit) return;
    try {
      await update_audit(editingAudit.id, editForm);
      setEditingAudit(null);
      setToast('Audit updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_audit(id); setToast('Audit deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); }
  };
  const handleInlineResultChange = async (audit: AuditResponse, newResult: AuditResult) => {
    try {
      await update_audit(audit.id, { result: newResult });
      setToast('Result updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<AuditResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'audit_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'audit_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'result', header: 'Result', render: (v, row) => (
      <select className={`inline-select pill ${resultPillClass(v as AuditResult)}`} value={String(v)} onChange={(e) => handleInlineResultChange(row, e.target.value as AuditResult)}>
        {AUDIT_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
      </select>
    )},
    { key: 'auditor_name', header: 'Auditor', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => { setEditingAudit(row); setEditForm({ audit_type: row.audit_type, audit_date: row.audit_date, result: row.result, findings: row.findings, auditor_name: row.auditor_name }); }}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audits</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Audit</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.audit_type ?? ''} onChange={(e) => setFilters((f) => ({ ...f, audit_type: (e.target.value as AuditType) || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {AUDIT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="select" value={filters.result ?? ''} onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value as AuditResult) || undefined, page: 1 }))}>
            <option value="">All Results</option>
            {AUDIT_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={audits} columns={columns} sortBy={filters.sort_by} sortOrder={filters.order} onSort={handleSort} />
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Audit</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}><option value="">Select module...</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.audit_type} onChange={(e) => setForm({ ...form, audit_type: e.target.value as AuditType })}>{AUDIT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Date</label><input className="form-input" type="date" value={form.audit_date} onChange={(e) => setForm({ ...form, audit_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Result</label><select className="form-select" value={form.result ?? ''} onChange={(e) => setForm({ ...form, result: (e.target.value as AuditResult) || undefined })}><option value="">Select...</option>{AUDIT_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Findings</label><textarea className="textarea" value={form.findings ?? ''} onChange={(e) => setForm({ ...form, findings: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Auditor Name</label><input className="form-input" value={form.auditor_name ?? ''} onChange={(e) => setForm({ ...form, auditor_name: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!form.module_id || !form.audit_date}>Create</button></div>
          </div>
        </div>
      )}
      {editingAudit && (
        <div className="modal-overlay" onClick={() => setEditingAudit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Audit</h2><button className="modal-close" onClick={() => setEditingAudit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={editForm.audit_type ?? 'security_scan'} onChange={(e) => setEditForm({ ...editForm, audit_type: e.target.value as AuditType })}>{AUDIT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Date</label><input className="form-input" type="date" value={editForm.audit_date ?? ''} onChange={(e) => setEditForm({ ...editForm, audit_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={editForm.result ?? 'pending'} onChange={(e) => setEditForm({ ...editForm, result: e.target.value as AuditResult })}>{AUDIT_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Findings</label><textarea className="textarea" value={editForm.findings ?? ''} onChange={(e) => setEditForm({ ...editForm, findings: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Auditor Name</label><input className="form-input" value={editForm.auditor_name ?? ''} onChange={(e) => setEditForm({ ...editForm, auditor_name: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingAudit(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}