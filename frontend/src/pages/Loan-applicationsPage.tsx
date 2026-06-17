import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loan_applications, list_borrowers, create_loan_application, update_loan_application, delete_loan_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, Borrower, LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20, status: searchParams.get('status') as LoanApplicationListParams['status'] || undefined, loan_type: searchParams.get('loan_type') as LoanApplicationListParams['loan_type'] || undefined });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApp, setEditingApp] = useState<LoanApplication | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<LoanApplicationCreate>({ borrower_id: '', loan_type: 'personal', amount_requested: 10000, term_months: 36, purpose: '' });
  const [editData, setEditData] = useState<LoanApplicationUpdate>({});
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const [appRes, borrowerRes] = await Promise.all([list_loan_applications(params), list_borrowers({ page_size: 100 })]);
      setApplications(appRes.items);
      setTotal(appRes.total);
      setTotalPages(appRes.total_pages);
      setBorrowers(borrowerRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => { setFilters(f => ({ ...f, search: val, page: 1 })); }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_loan_application(formData);
      setShowCreateModal(false);
      setFormData({ borrower_id: '', loan_type: 'personal', amount_requested: 10000, term_months: 36, purpose: '' });
      loadData(filters);
      showToast('Application created successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleEdit = async () => {
    if (!editingApp) return;
    try {
      await update_loan_application(editingApp.id, editData);
      setShowEditModal(false);
      loadData(filters);
      showToast('Application updated successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string, status: string) => {
    if (status !== 'draft') { showToast('Only draft applications can be deleted'); return; }
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      loadData(filters);
      showToast('Application deleted successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const openEditModal = (app: LoanApplication) => {
    if (app.status !== 'draft') { showToast('Only draft applications can be edited'); return; }
    setEditingApp(app);
    setEditData({ amount_requested: app.amount_requested, term_months: app.term_months, purpose: app.purpose });
    setShowEditModal(true);
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getLoanTypePill = (type: string) => {
    const map: Record<string, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-orange' };
    return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
  };
  const columns: Column<LoanApplication>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'borrower_id', header: 'Borrower', render: (_, row) => row.borrower ? `${row.borrower.first_name} ${row.borrower.last_name}` : '-' },
    { key: 'loan_type', header: 'Type', render: (v) => getLoanTypePill(String(v)) },
    { key: 'amount_requested', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'term_months', header: 'Term', render: (v) => `${v} mo` },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={() => navigate(`/applications/${row.id}`)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="icon-btn" title="Edit" disabled={row.status !== 'draft'} onClick={() => openEditModal(row)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn" title="Delete" disabled={row.status !== 'draft'} onClick={() => handleDelete(row.id, row.status)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="filters-bar">
        <div className="filter-group"><label>Search</label><input type="text" className="filter-input" placeholder="Application number..." onChange={e => handleSearchChange(e.target.value)} /></div>
        <div className="filter-group"><label>Loan Type</label><select className="filter-select" value={filters.loan_type || ''} onChange={e => setFilters(f => ({ ...f, loan_type: e.target.value as typeof filters.loan_type || undefined, page: 1 }))}><option value="">All</option>{LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label>Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined, page: 1 }))}><option value="">All</option>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
        <div style={{ marginLeft: 'auto' }}><button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button></div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : applications.length === 0 ? (
          <div className="empty-state"><h3>No applications found</h3><p>Create a new loan application to get started</p><button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button></div>
        ) : (
          <>
            <DataTable data={applications} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {applications.length} of {total} applications</span>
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
            <div className="modal-header"><span className="modal-title">New Loan Application</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Borrower <span className="required">*</span></label><select className="form-select" value={formData.borrower_id} onChange={e => setFormData(d => ({ ...d, borrower_id: e.target.value }))}><option value="">Select borrower...</option>{borrowers.map(b => <option key={b.id} value={b.id}>{b.first_name} {b.last_name}</option>)}</select></div>
              <div className="form-group"><label>Loan Type <span className="required">*</span></label><select className="form-select" value={formData.loan_type} onChange={e => setFormData(d => ({ ...d, loan_type: e.target.value as typeof formData.loan_type }))}>{LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Amount <span className="required">*</span></label><input type="number" className="form-input" value={formData.amount_requested} onChange={e => setFormData(d => ({ ...d, amount_requested: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>Term (months) <span className="required">*</span></label><input type="number" className="form-input" value={formData.term_months} onChange={e => setFormData(d => ({ ...d, term_months: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label>Purpose <span className="required">*</span></label><textarea className="form-textarea" value={formData.purpose} onChange={e => setFormData(d => ({ ...d, purpose: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create Application</button></div>
          </div>
        </div>
      )}
      {showEditModal && editingApp && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Application</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Amount <span className="required">*</span></label><input type="number" className="form-input" value={editData.amount_requested || 0} onChange={e => setEditData(d => ({ ...d, amount_requested: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>Term (months) <span className="required">*</span></label><input type="number" className="form-input" value={editData.term_months || 0} onChange={e => setEditData(d => ({ ...d, term_months: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label>Purpose <span className="required">*</span></label><textarea className="form-textarea" value={editData.purpose || ''} onChange={e => setEditData(d => ({ ...d, purpose: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save Changes</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}