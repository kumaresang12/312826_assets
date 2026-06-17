import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_borrowers, create_borrower, update_borrower, delete_borrower } from '../api-client';
import type { BorrowerResponse, BorrowerCreate, BorrowerUpdate, BorrowerListParams, BorrowerStatus, EmploymentStatus } from '../types';
import { BORROWER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function getStatusPill(status: string) {
  const map: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', blacklisted: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}
export default function BorrowersPage() {
  const navigate = useNavigate();
  const [borrowers, setBorrowers] = useState<BorrowerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<BorrowerListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BorrowerResponse | null>(null);
  const [form, setForm] = useState<BorrowerCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '',
    annual_income: 0, employment_status: 'employed', status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: BorrowerListParams) => {
    setLoading(true);
    try {
      const res = await list_borrowers(p);
      setBorrowers(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '', annual_income: 0, employment_status: 'employed', status: 'active' });
    setShowModal(true);
  };
  const openEdit = (b: BorrowerResponse) => {
    setEditItem(b);
    setForm({
      first_name: b.first_name, last_name: b.last_name, email: b.email, phone: b.phone,
      date_of_birth: b.date_of_birth, ssn_last_four: b.ssn_last_four, annual_income: b.annual_income,
      employment_status: b.employment_status, employer_name: b.employer_name,
      address_line1: b.address_line1, address_line2: b.address_line2, city: b.city,
      state: b.state, zip_code: b.zip_code, status: b.status
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: BorrowerUpdate = { ...form };
        await update_borrower(editItem.id, upd);
        setToast({ msg: 'Borrower updated', type: 'success' });
      } else {
        await create_borrower(form);
        setToast({ msg: 'Borrower created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (b: BorrowerResponse) => {
    if (!window.confirm('Are you sure you want to delete this borrower?')) return;
    try {
      await delete_borrower(b.id);
      setToast({ msg: 'Borrower deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<BorrowerResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_status', header: 'Employment', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'annual_income', header: 'Annual Income', render: v => formatCurrency(Number(v)) },
    { key: 'credit_score', header: 'Credit Score', render: v => v !== null ? String(v) : '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Borrowers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Borrower</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name, email, phone..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as BorrowerStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={borrowers} columns={columns} onRowClick={r => navigate(`/borrowers/${r.id}`)} />
          <div className="pagination">
            <span className="pagination-info">Showing {borrowers.length} of {total} borrowers</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '8px 12px' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Borrower' : 'Add Borrower'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">SSN Last 4</label>
                  <input className="form-input" maxLength={4} value={form.ssn_last_four} onChange={e => setForm(f => ({ ...f, ssn_last_four: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Annual Income</label>
                  <input type="number" className="form-input" value={form.annual_income} onChange={e => setForm(f => ({ ...f, annual_income: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Employment Status</label>
                  <select className="form-select" value={form.employment_status} onChange={e => setForm(f => ({ ...f, employment_status: e.target.value as EmploymentStatus }))}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Employer Name</label>
                <input className="form-input" value={form.employer_name || ''} onChange={e => setForm(f => ({ ...f, employer_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as BorrowerStatus }))}>
                    {BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}