import { useState, useEffect } from 'react';
import { list_defect_codes, create_defect_code, update_defect_code, delete_defect_code } from '../api-client';
import type { DefectCode, DefectCodeListParams, DefectCodeCreate, DefectCodeUpdate, Severity } from '../types';
import { SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectCodesPage() {
  const [items, setItems] = useState<DefectCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectCodeListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<DefectCode | null>(null);
  const [form, setForm] = useState<DefectCodeCreate>({ code: '', description: '', severity: 'minor', category: '', is_active: true });
  const [editForm, setEditForm] = useState<DefectCodeUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_defect_codes(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const severityPill = (s: string) => {
    const cls = s === 'critical' ? 'pill-red' : s === 'major' ? 'pill-orange' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const columns: Column<DefectCode>[] = [
    { key: 'code', header: 'Code' },
    { key: 'description', header: 'Description' },
    { key: 'severity', header: 'Severity', render: (v) => severityPill(String(v)) },
    { key: 'category', header: 'Category' },
    { key: 'is_active', header: 'Active', render: (v) => v ? <span className="pill pill-green">Yes</span> : <span className="pill pill-gray">No</span> },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_defect_code(form);
      setShowCreate(false);
      setForm({ code: '', description: '', severity: 'minor', category: '', is_active: true });
      setToast('Defect code created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_defect_code(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Defect code updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: DefectCode) => {
    if (!window.confirm(`Delete defect code "${item.code}"?`)) return;
    try {
      await delete_defect_code(item.id);
      setToast('Defect code deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: DefectCode) => {
    setShowEdit(item);
    setEditForm({ description: item.description, severity: item.severity, category: item.category, is_active: item.is_active });
  };
  return (
    <div>
      <div className="page-header flex-between">
        <div><h1 className="page-title">Defect Codes</h1><p className="page-subtitle">Configure defect code library</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Defect Code</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value || undefined })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Active Only</label>
          <input type="checkbox" checked={filters.is_active === true} onChange={(e) => setFilters({ ...filters, is_active: e.target.checked ? true : undefined })} style={{ width: 24, height: 24 }} />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr>{columns.map((col) => <th key={String(col.key)}>{col.header}</th>)}<th>Actions</th></tr></thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={columns.length + 1} className="empty-state">No defect codes found.</td></tr>
                ) : (
                  items.map((row) => (
                    <tr key={row.id}>
                      {columns.map((col) => (<td key={String(col.key)}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>))}
                      <td>
                        <div className="actions">
                          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Defect Code</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Code <span className="form-required">*</span></label><input className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description <span className="form-required">*</span></label><input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity <span className="form-required">*</span></label><select className="form-input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Category <span className="form-required">*</span></label><input className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="form-group"><label className="form-label"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} style={{ marginRight: 8 }} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Defect Code - {showEdit.code}</span><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="form-input" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Category</label><input className="form-input" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} /></div>
              <div className="form-group"><label className="form-label"><input type="checkbox" checked={editForm.is_active ?? true} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} style={{ marginRight: 8 }} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}