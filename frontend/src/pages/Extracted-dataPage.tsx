import { useState, useEffect } from 'react';
import { list_extracted_data, update_extracted_data } from '../api-client';
import type { ExtractedDataResponse, ExtractedDataListParams, ExtractedDataUpdateRequest } from '../types';
import { VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExtractedDataPage() {
  const [data, setData] = useState<ExtractedDataResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ExtractedDataListParams>({ page: 1, page_size: 20 });
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<ExtractedDataResponse | null>(null);
  const [form, setForm] = useState<ExtractedDataUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_extracted_data(filters);
      setData(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleEdit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await update_extracted_data(selected.id, form);
      showToast('success', 'Data updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openEdit = (item: ExtractedDataResponse) => {
    setSelected(item);
    setForm({ field_value: item.field_value, validation_status: item.validation_status });
    setShowEdit(true);
  };
  const columns: Column<ExtractedDataResponse>[] = [
    { key: 'field_name', header: 'Field' },
    { key: 'field_value', header: 'Value' },
    { key: 'field_type', header: 'Type' },
    { key: 'confidence_score', header: 'Confidence', render: v => `${(Number(v) * 100).toFixed(0)}%` },
    { key: 'validation_status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'is_manually_corrected', header: 'Corrected', render: v => v ? '✓' : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => <button className="btn btn-ghost btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button> }
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Extracted Data</h1><p className="page-subtitle">{total} records</p></div>
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
      </div>
      <div className="filters-bar">
        <select className="select" value={filters.validation_status || ''} onChange={e => setFilters(f => ({ ...f, validation_status: e.target.value as ExtractedDataListParams['validation_status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="text" className="input" placeholder="Field name" value={filters.field_name || ''} onChange={e => setFilters(f => ({ ...f, field_name: e.target.value || undefined, page: 1 }))} />
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No extracted data." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {showEdit && selected && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Data</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Value</label><textarea className="form-textarea" value={form.field_value || ''} onChange={e => setForm(f => ({ ...f, field_value: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.validation_status || ''} onChange={e => setForm(f => ({ ...f, validation_status: e.target.value as typeof form.validation_status }))}>{VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}