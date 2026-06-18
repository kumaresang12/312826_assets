import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_validations, create_validation, update_validation, delete_validation, list_applications } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { VALIDATION_TYPE_OPTIONS, VALIDATION_RESULT_OPTIONS } from '../types';
import type { Validation, ValidationCreate, ValidationUpdate, ValidationListParams, Application } from '../types';
export default function ValidationsPage() {
  const [searchParams] = useSearchParams();
  const [validations, setValidations] = useState<Validation[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({
    application_id: searchParams.get('application_id') || undefined,
    validation_type: (searchParams.get('validation_type') as ValidationListParams['validation_type']) || undefined,
    result: (searchParams.get('result') as ValidationListParams['result']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVal, setEditingVal] = useState<Validation | null>(null);
  const [form, setForm] = useState<ValidationCreate>({ application_id: '', validation_name: '', validation_type: 'data_consistency' });
  const [editForm, setEditForm] = useState<ValidationUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApps(res.items);
      } catch (e) { console.error(e); }
    };
    loadApps();
  }, []);
  const loadValidations = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const res = await list_validations(params);
      setValidations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadValidations(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof ValidationListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditingVal(null);
    setForm({ application_id: '', validation_name: '', validation_type: 'data_consistency' });
    setModalOpen(true);
  };
  const openEdit = (val: Validation) => {
    setEditingVal(val);
    setEditForm({ validation_name: val.validation_name, validation_type: val.validation_type, result: val.result, source_row_count: val.source_row_count, target_row_count: val.target_row_count, checksum_match: val.checksum_match, execution_time_ms: val.execution_time_ms, details: val.details });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingVal) {
        const updated = await update_validation(editingVal.id, editForm);
        setValidations(v => v.map(x => x.id === updated.id ? updated : x));
        setToast('Validation updated');
      } else {
        await create_validation(form);
        loadValidations(filters);
        setToast('Validation created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (val: Validation) => {
    if (!window.confirm(`Delete "${val.validation_name}"?`)) return;
    try {
      await delete_validation(val.id);
      setValidations(v => v.filter(x => x.id !== val.id));
      setToast('Validation deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const resultColors: Record<string, string> = { pending: 'gray', pass: 'green', fail: 'red', warning: 'yellow' };
  const columns: Column<Validation>[] = [
    { key: 'validation_name', header: 'Name' },
    { key: 'validation_type', header: 'Type', render: v => <span className="pill pill-purple">{(v as string).replace('_', ' ')}</span> },
    { key: 'result', header: 'Result', render: v => <span className={`pill pill-${resultColors[v as string]}`}>{v as string}</span> },
    { key: 'source_row_count', header: 'Source Rows', render: v => v !== null ? (v as number).toLocaleString() : '-' },
    { key: 'target_row_count', header: 'Target Rows', render: v => v !== null ? (v as number).toLocaleString() : '-' },
    { key: 'checksum_match', header: 'Checksum', render: v => v === null ? '-' : v ? '✅' : '❌' },
    { key: 'executed_at', header: 'Executed', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Validation</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" value={filters.application_id ?? ''} onChange={e => handleFilterChange('application_id', e.target.value)}>
            <option value="">All</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Validation Type</label>
          <select className="filter-select" value={filters.validation_type ?? ''} onChange={e => handleFilterChange('validation_type', e.target.value)}>
            <option value="">All</option>
            {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="filter-select" value={filters.result ?? ''} onChange={e => handleFilterChange('result', e.target.value)}>
            <option value="">All</option>
            {VALIDATION_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<Validation> data={validations} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
          <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
          <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingVal ? 'Edit Validation' : 'New Validation'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              {editingVal ? (
                <>
                  <div className="form-group"><label className="form-label required">Validation Name</label><input className="form-input" value={editForm.validation_name || ''} onChange={e => setEditForm(f => ({ ...f, validation_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Validation Type</label><select className="form-select" value={editForm.validation_type} onChange={e => setEditForm(f => ({ ...f, validation_type: e.target.value as ValidationUpdate['validation_type'] }))}>{VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={editForm.result} onChange={e => setEditForm(f => ({ ...f, result: e.target.value as ValidationUpdate['result'] }))}>{VALIDATION_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group"><label className="form-label">Source Row Count</label><input type="number" className="form-input" value={editForm.source_row_count ?? ''} onChange={e => setEditForm(f => ({ ...f, source_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
                    <div className="form-group"><label className="form-label">Target Row Count</label><input type="number" className="form-input" value={editForm.target_row_count ?? ''} onChange={e => setEditForm(f => ({ ...f, target_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
                  </div>
                  <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.checksum_match || false} onChange={e => setEditForm(f => ({ ...f, checksum_match: e.target.checked }))} /><label className="form-label">Checksum Match</label></div>
                  <div className="form-group"><label className="form-label">Execution Time (ms)</label><input type="number" className="form-input" value={editForm.execution_time_ms ?? ''} onChange={e => setEditForm(f => ({ ...f, execution_time_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
                  <div className="form-group"><label className="form-label">Details</label><textarea className="form-textarea" value={editForm.details || ''} onChange={e => setEditForm(f => ({ ...f, details: e.target.value || null }))} /></div>
                </>
              ) : (
                <>
                  <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select...</option>{apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label required">Validation Name</label><input className="form-input" value={form.validation_name} onChange={e => setForm(f => ({ ...f, validation_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Validation Type</label><select className="form-select" value={form.validation_type} onChange={e => setForm(f => ({ ...f, validation_type: e.target.value as ValidationCreate['validation_type'] }))}>{VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group"><label className="form-label">Source Row Count</label><input type="number" className="form-input" value={form.source_row_count ?? ''} onChange={e => setForm(f => ({ ...f, source_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
                    <div className="form-group"><label className="form-label">Target Row Count</label><input type="number" className="form-input" value={form.target_row_count ?? ''} onChange={e => setForm(f => ({ ...f, target_row_count: e.target.value ? Number(e.target.value) : null }))} /></div>
                  </div>
                  <div className="form-group form-checkbox"><input type="checkbox" checked={form.checksum_match || false} onChange={e => setForm(f => ({ ...f, checksum_match: e.target.checked }))} /><label className="form-label">Checksum Match</label></div>
                  <div className="form-group"><label className="form-label">Execution Time (ms)</label><input type="number" className="form-input" value={form.execution_time_ms ?? ''} onChange={e => setForm(f => ({ ...f, execution_time_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
                  <div className="form-group"><label className="form-label">Details</label><textarea className="form-textarea" value={form.details || ''} onChange={e => setForm(f => ({ ...f, details: e.target.value || null }))} /></div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || (editingVal ? !editForm.validation_name : (!form.application_id || !form.validation_name))}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}