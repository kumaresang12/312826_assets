import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_compliance_checks, create_compliance_check, update_compliance_check, delete_compliance_check, list_employees } from '../api-client';
import type { ComplianceCheckResponse, ComplianceCheckCreate, ComplianceCheckUpdate, ComplianceCheckListParams, EmployeeResponse, CheckType, ComplianceStatus } from '../types';
import { CHECK_TYPE_OPTIONS, COMPLIANCE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ComplianceChecksPage() {
  const [searchParams] = useSearchParams();
  const [checks, setChecks] = useState<ComplianceCheckResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComplianceCheckListParams>({
    status: (searchParams.get('status') as ComplianceStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComplianceCheckResponse | null>(null);
  const [form, setForm] = useState<ComplianceCheckCreate>({
    employee_id: '',
    check_type: 'background_check',
    due_date: '',
    vendor_name: '',
    notes: ''
  });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: ComplianceCheckListParams) => {
    setLoading(true);
    try {
      const res = await list_compliance_checks(params);
      setChecks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadEmployees = async () => {
    try {
      const res = await list_employees({ page_size: 100 });
      setEmployees(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
    loadEmployees();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ employee_id: '', check_type: 'background_check', due_date: '', vendor_name: '', notes: '' });
    setShowModal(true);
  };
  const openEdit = (item: ComplianceCheckResponse) => {
    setEditItem(item);
    setForm({ employee_id: item.employee_id, check_type: item.check_type, due_date: item.due_date, vendor_name: item.vendor_name || '', notes: item.notes || '' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComplianceCheckUpdate = { due_date: form.due_date, vendor_name: form.vendor_name || null, notes: form.notes || null };
        const updated = await update_compliance_check(editItem.id, updateData);
        setChecks(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Check updated');
      } else {
        const created = await create_compliance_check(form);
        setChecks(prev => [created, ...prev]);
        setToast('Check created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this compliance check?')) return;
    try {
      await delete_compliance_check(id);
      setChecks(prev => prev.filter(c => c.id !== id));
      setToast('Check deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComplianceCheckResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'check_type', header: 'Type', render: v => <span className="pill">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date' },
    { key: 'completed_date', header: 'Completed', render: v => v || '-' },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue-badge">⚠️ Overdue</span> : '-' },
    { key: 'vendor_name', header: 'Vendor', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Checks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Check</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Employee</label>
          <select className="filter-select" value={filters.employee_id || ''} onChange={e => setFilters(f => ({ ...f, employee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Check Type</label>
          <select className="filter-select" value={filters.check_type || ''} onChange={e => setFilters(f => ({ ...f, check_type: (e.target.value as CheckType) || undefined, page: 1 }))}>
            <option value="">All</option>
            {CHECK_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ComplianceStatus) || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPLIANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable<ComplianceCheckResponse> data={checks} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Check' : 'Add Check'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Employee</label>
                    <select className="form-select" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                      <option value="">Select employee</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Check Type</label>
                    <select className="form-select" value={form.check_type} onChange={e => setForm(f => ({ ...f, check_type: e.target.value as CheckType }))}>
                      {CHECK_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input className="form-input" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Vendor Name</label>
                <input className="form-input" value={form.vendor_name || ''} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}