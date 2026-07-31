import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_quality_gates, create_quality_gate, update_quality_gate, delete_quality_gate } from '../api-client';
import type { QualityGateResponse, QualityGateCreate, QualityGateUpdate, QualityGateListParams } from '../types';
import { QUALITY_GATE_STATUS_OPTIONS, QualityGateStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<string, string> = { pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red' };
export default function QualityGatesPage() {
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<QualityGateResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityGateListParams>(() => ({
    status: searchParams.get('status') as QualityGateListParams['status'] || undefined,
  }));
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<QualityGateResponse | null>(null);
  const [form, setForm] = useState<QualityGateCreate>({ gate_number: 1, name: '', target_month: 1 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: QualityGateListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_gates({ ...params, page });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = () => {
    setEditItem(null);
    setForm({ gate_number: 1, name: '', target_month: 1 });
    setShowModal(true);
  };
  const handleEdit = (item: QualityGateResponse) => {
    setEditItem(item);
    setForm({
      gate_number: item.gate_number,
      name: item.name,
      description: item.description || undefined,
      target_month: item.target_month,
      status: item.status,
      criteria: item.criteria || undefined,
      notes: item.notes || undefined,
    });
    setShowModal(true);
  };
  const handleDelete = async (item: QualityGateResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_quality_gate(item.id);
      setData((d) => d.filter((x) => x.id !== item.id));
      setToast('Quality gate deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: QualityGateUpdate = {
          name: form.name,
          description: form.description,
          target_month: form.target_month,
          status: form.status,
          criteria: form.criteria,
          notes: form.notes,
        };
        const updated = await update_quality_gate(editItem.id, updateData);
        setData((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Quality gate updated');
      } else {
        const created = await create_quality_gate(form);
        setData((d) => [...d, created]);
        setToast('Quality gate created');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'gate_number', header: 'Gate #' },
    { key: 'name', header: 'Name' },
    { key: 'target_month', header: 'Target Month', render: (v) => `Month ${v}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as string]}`}>{String(v)}</span> },
    { key: 'criteria', header: 'Criteria', render: (v) => v ? String(v).substring(0, 50) + (String(v).length > 50 ? '...' : '') : '—' },
    { key: 'notes', header: 'Notes', render: (v) => v ? String(v).substring(0, 50) + (String(v).length > 50 ? '...' : '') : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Gates ({total})</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Quality Gate</button>
      </div>
      <div className="filters">
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: (e.target.value || undefined) as QualityGateStatus | undefined })); }} value={filters.status || ''}>
          <option value="">All Status</option>
          {QUALITY_GATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={data} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Quality Gate' : 'New Quality Gate'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Gate Number</label>
                  <input className="form-input" type="number" min="1" max="10" value={form.gate_number} onChange={(e) => setForm({ ...form, gate_number: Number(e.target.value) })} required />
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Month</label>
                <input className="form-input" type="number" min="1" max="24" value={form.target_month} onChange={(e) => setForm({ ...form, target_month: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {QUALITY_GATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Criteria</label>
                <textarea className="form-textarea" value={form.criteria || ''} onChange={(e) => setForm({ ...form, criteria: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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