import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_borrowers, create_borrower, update_borrower, delete_borrower } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { Borrower, BorrowerCreate, BorrowerUpdate, BorrowerListParams, BORROWER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
export default function BorrowersPage() {
  const navigate = useNavigate();
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BorrowerListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBorrower, setEditingBorrower] = useState<Borrower | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<BorrowerCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '',
    ssn_last_four: '', address_line1: '', address_line2: '', city: '', state: '',
    zip_code: '', employment_status: 'employed', annual_income: 0
  });
  const [editData, setEditData] = useState<BorrowerUpdate>({});
  const loadData = async (params: BorrowerListParams) => {
    setLoading(true);
    try {
      const res = await list_borrowers(params);
      setBorrowers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_borrower(formData);
      setShowCreateModal(false);
      setFormData({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '', address_line1: '', address_line2: '', city: '', state: '', zip_code: '', employment_status: 'employed', annual_income: 0 });
      loadData(filters);
      showToast('Borrower created successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleEdit = async () => {
    if (!editingBorrower) return;
    try {
      await update_borrower(editingBorrower.id, editData);
      setShowEditModal(false);
      setEditingBorrower(null);
      loadData(filters);
      showToast('Borrower updated successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this borrower?')) return;
    try {
      await delete_borrower(id);
      loadData(filters);
      showToast('Borrower deleted successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const openEditModal = (b: Borrower) => {
    setEditingBorrower(b);
    setEditData({ first_name: b.first_name, last_name: b.last_name, email: b.email, phone: b.phone, address_line1: b.address_line1, address_line2: b.address_line2, city: b.city, state: b.state, zip_code: b.zip_code, employment_status: b.employment_status, annual_income: b.annual_income, status: b.status });
    setShowEditModal(true);
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getEmploymentDisplay = (s: string) => {
    const map: Record<string, string> = { employed: 'Employed', self_employed: 'Self-Employed', unemployed: 'Unemployed', retired: 'Retired' };
    return map[s] || s;
  };
  const columns: Column<Borrower>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_status', header: 'Employment', render: (v) => getEmploymentDisplay(String(v)) },
    { key: 'annual_income', header: 'Annual Income', render: (v) => formatCurrency(Number(v)) },
    { key: 'credit_score', header: 'Credit Score', render: (v) => v ?? 'N/A' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={() => navigate(`/borrowers/${row.id}`)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn" title="Delete" onClick={() => handleDelete(row.id)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="filter-input" placeholder="Name, email, phone..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined, page: 1 }))}>
            <option value="">All</option>
            {BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Borrower</button>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : borrowers.length === 0 ? (
          <div className="empty-state"><h3>No borrowers found</h3><p>Get started by adding your first borrower</p><button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Borrower</button></div>
        ) : (
          <>
            <DataTable data={borrowers} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {borrowers.length} of {total} borrowers</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Borrower</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input className="form-input" value={formData.first_name} onChange={e => setFormData(d => ({ ...d, first_name: e.target.value }))} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input className="form-input" value={formData.last_name} onChange={e => setFormData(d => ({ ...d, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Email <span className="required">*</span></label><input type="email" className="form-input" value={formData.email} onChange={e => setFormData(d => ({ ...d, email: e.target.value }))} /></div>
                <div className="form-group"><label>Phone <span className="required">*</span></label><input className="form-input" value={formData.phone} onChange={e => setFormData(d => ({ ...d, phone: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Date of Birth <span className="required">*</span></label><input type="date" className="form-input" value={formData.date_of_birth} onChange={e => setFormData(d => ({ ...d, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label>SSN (Last 4) <span className="required">*</span></label><input className="form-input" maxLength={4} value={formData.ssn_last_four} onChange={e => setFormData(d => ({ ...d, ssn_last_four: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label>Address Line 1 <span className="required">*</span></label><input className="form-input" value={formData.address_line1} onChange={e => setFormData(d => ({ ...d, address_line1: e.target.value }))} /></div>
              <div className="form-group"><label>Address Line 2</label><input className="form-input" value={formData.address_line2 || ''} onChange={e => setFormData(d => ({ ...d, address_line2: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>City <span className="required">*</span></label><input className="form-input" value={formData.city} onChange={e => setFormData(d => ({ ...d, city: e.target.value }))} /></div>
                <div className="form-group"><label>State <span className="required">*</span></label><input className="form-input" value={formData.state} onChange={e => setFormData(d => ({ ...d, state: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Zip Code <span className="required">*</span></label><input className="form-input" value={formData.zip_code} onChange={e => setFormData(d => ({ ...d, zip_code: e.target.value }))} /></div>
                <div className="form-group"><label>Employment Status <span className="required">*</span></label><select className="form-select" value={formData.employment_status} onChange={e => setFormData(d => ({ ...d, employment_status: e.target.value as typeof formData.employment_status }))}>{EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{getEmploymentDisplay(s)}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Annual Income <span className="required">*</span></label><input type="number" className="form-input" value={formData.annual_income} onChange={e => setFormData(d => ({ ...d, annual_income: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create Borrower</button></div>
          </div>
        </div>
      )}
      {showEditModal && editingBorrower && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Borrower</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input className="form-input" value={editData.first_name || ''} onChange={e => setEditData(d => ({ ...d, first_name: e.target.value }))} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input className="form-input" value={editData.last_name || ''} onChange={e => setEditData(d => ({ ...d, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Email <span className="required">*</span></label><input type="email" className="form-input" value={editData.email || ''} onChange={e => setEditData(d => ({ ...d, email: e.target.value }))} /></div>
                <div className="form-group"><label>Phone <span className="required">*</span></label><input className="form-input" value={editData.phone || ''} onChange={e => setEditData(d => ({ ...d, phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label>Address Line 1 <span className="required">*</span></label><input className="form-input" value={editData.address_line1 || ''} onChange={e => setEditData(d => ({ ...d, address_line1: e.target.value }))} /></div>
              <div className="form-group"><label>Address Line 2</label><input className="form-input" value={editData.address_line2 || ''} onChange={e => setEditData(d => ({ ...d, address_line2: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>City <span className="required">*</span></label><input className="form-input" value={editData.city || ''} onChange={e => setEditData(d => ({ ...d, city: e.target.value }))} /></div>
                <div className="form-group"><label>State <span className="required">*</span></label><input className="form-input" value={editData.state || ''} onChange={e => setEditData(d => ({ ...d, state: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Zip Code <span className="required">*</span></label><input className="form-input" value={editData.zip_code || ''} onChange={e => setEditData(d => ({ ...d, zip_code: e.target.value }))} /></div>
                <div className="form-group"><label>Status <span className="required">*</span></label><select className="form-select" value={editData.status || ''} onChange={e => setEditData(d => ({ ...d, status: e.target.value as typeof editData.status }))}>{BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Employment Status <span className="required">*</span></label><select className="form-select" value={editData.employment_status || ''} onChange={e => setEditData(d => ({ ...d, employment_status: e.target.value as typeof editData.employment_status }))}>{EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{getEmploymentDisplay(s)}</option>)}</select></div>
                <div className="form-group"><label>Annual Income <span className="required">*</span></label><input type="number" className="form-input" value={editData.annual_income || 0} onChange={e => setEditData(d => ({ ...d, annual_income: Number(e.target.value) }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save Changes</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}