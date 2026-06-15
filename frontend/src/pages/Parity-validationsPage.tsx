import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_parity_validations, create_parity_validation, delete_parity_validation } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ParityValidationResponse, ParityValidationCreate, ParityValidationListParams, ValidationResult } from '../types';
import { VALIDATION_RESULT_OPTIONS } from '../types';

const resultPillClass: Record<ValidationResult, string> = { matched: 'pill-green', partial: 'pill-yellow', mismatched: 'pill-red' };

export default function ParityValidationsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ParityValidationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ParityValidationListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ParityValidationCreate>({ playwright_tests_run: 0, selenium_tests_run: 0 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = async (p: ParityValidationListParams) => {
    setLoading(true);
    try { const res = await list_parity_validations(p); setData(res.items); setTotal(res.total); setPage(res.page); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setForm({ playwright_tests_run: 0, playwright_tests_passed: 0, selenium_tests_run: 0, selenium_tests_passed: 0, notes: '' }); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      await create_parity_validation(form);
      setModalOpen(false); load(filters); setToast({ msg: 'Validation recorded', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try { await delete_parity_validation(id); load(filters); setToast({ msg: 'Validation deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };

  const columns: Column<ParityValidationResponse>[] = [
    { key: 'validated_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'playwright_pass_rate', header: 'PW Pass Rate', render: v => `${(Number(v) * 100).toFixed(1)}%` },
    { key: 'selenium_pass_rate', header: 'Se Pass Rate', render: v => `${(Number(v) * 100).toFixed(1)}%` },
    { key: 'parity_percentage', header: 'Parity', render: v => <strong>{Number(v).toFixed(1)}%</strong> },
    { key: 'validation_result', header: 'Result', render: v => <span className={`pill ${resultPillClass[v as ValidationResult]}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/parity/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Parity Validations</h1><p className="page-subtitle">Compare Playwright vs Selenium results</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Run Validation</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.validation_result || ''} onChange={e => setFilters({ ...filters, validation_result: e.target.value as ValidationResult || undefined, page: 1 })}>
          <option value="">All Results</option>
          {VALIDATION_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No validations found" />
      {total > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Run Validation</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Playwright Tests Run<span className="required">*</span></label><input className="form-input" type="number" value={form.playwright_tests_run} onChange={e => setForm({ ...form, playwright_tests_run: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Playwright Tests Passed</label><input className="form-input" type="number" value={form.playwright_tests_passed || 0} onChange={e => setForm({ ...form, playwright_tests_passed: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Selenium Tests Run<span className="required">*</span></label><input className="form-input" type="number" value={form.selenium_tests_run} onChange={e => setForm({ ...form, selenium_tests_run: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Selenium Tests Passed</label><input className="form-input" type="number" value={form.selenium_tests_passed || 0} onChange={e => setForm({ ...form, selenium_tests_passed: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Record</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}