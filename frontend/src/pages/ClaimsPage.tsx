import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, submit_claim, list_employees, list_projects } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, EmployeeResponse, ProjectResponse, Category } from '../types';
import { CLAIM_STATUS_OPTIONS, CATEGORY_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
  approved: 'pill-green', processing: 'pill-purple', reimbursed: 'pill-teal', rejected: 'pill-red'
};
const categoryColors: Record<string, string> = {
  meals: 'pill-orange', travel: 'pill-blue', mileage: 'pill-purple',
  lodging: 'pill-teal', supplies: 'pill-gray', other: 'pill-gray'
};
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [form, setForm] = useState<ClaimCreate>({
    employee_id: '', amount: 0, category: 'meals', expense_date: '', description: ''
  });
  const [submitting, setSubmitting] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  useEffect(() => {
    loadEmployeesAndProjects();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function loadData() {
    setLoading(true);
    try {
      const res = await list_claims({ ...filters, page, page_size: 20 });
      setClaims(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  async function loadEmployeesAndProjects() {
    try {
      const [empRes, projRes] = await Promise.all([
        list_employees({ is_active: true, page_size: 100 }),
        list_projects({ is_active: true, page_size: 100 })
      ]);
      setEmployees(empRes.items);
      setProjects(projRes.items);
    } catch (e) { console.error(e); }
  }
  function openCreate() {
    setEditingClaim(null);
    setForm({ employee_id: '', amount: 0, category: 'meals', expense_date: '', description: '' });
    setShowModal(true);
  }
  function openEdit(claim: ClaimResponse) {
    if (claim.status !== 'draft') return;
    setEditingClaim(claim);
    setForm({
      employee_id: claim.employee_id,
      project_id: claim.project_id,
      amount: claim.amount,
      category: claim.category,
      description: claim.description,
      expense_date: claim.expense_date,
      receipt_url: claim.receipt_url,
      mileage_miles: claim.mileage_miles,
      justification: claim.justification
    });
    setShowModal(true);
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting('form');
    try {
      if (editingClaim) {
        const updateData: ClaimUpdate = {
          project_id: form.project_id,
          amount: form.amount,
          category: form.category,
          description: form.description,
          expense_date: form.expense_date,
          receipt_url: form.receipt_url,
          mileage_miles: form.mileage_miles,
          justification: form.justification
        };
        const updated = await update_claim(editingClaim.id, updateData);
        setClaims(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Claim updated');
      } else {
        const created = await create_claim(form);
        setClaims(prev => [created, ...prev]);
        setToast('Claim created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(null); }
  }
  async function handleDelete(id: string) {
    if (!window.confirm('Delete this claim?')) return;
    try {
      await delete_claim(id);
      setClaims(prev => prev.filter(c => c.id !== id));
      setToast('Claim deleted');
    } catch (e) { setToast((e as Error).message); }
  }
  async function handleSubmitClaim(id: string) {
    if (!window.confirm('Submit this claim for review?')) return;
    setSubmitting(id);
    try {
      const updated = await submit_claim(id);
      setClaims(prev => prev.map(c => c.id === updated.id ? updated : c));
      setToast('Claim submitted');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(null); }
  }
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'category', header: 'Category', render: (v) => <span className={`pill ${categoryColors[v as string] || 'pill-gray'}`}>{String(v)}</span> },
    { key: 'amount', header: 'Amount', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'project_code', header: 'Project', render: (v) => v || '-' },
    { key: 'expense_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as string] || 'pill-gray'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  if (loading && claims.length === 0) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expense Claims</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Claim</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined }))}>
              <option value="">All</option>
              {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Category</label>
            <select value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as Category || undefined }))}>
              <option value="">All</option>
              {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Project Code</label>
            <input type="text" value={filters.project_code || ''} onChange={e => setFilters(f => ({ ...f, project_code: e.target.value || undefined }))} placeholder="Search..." />
          </div>
          <div className="filter-group">
            <label>From Date</label>
            <input type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined }))} />
          </div>
          <div className="filter-group">
            <label>To Date</label>
            <input type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined }))} />
          </div>
        </div>
        {claims.length === 0 ? (
          <div className="empty-state">
            <p>No claims found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Claim</button>
          </div>
        ) : (
          <>
            <DataTable data={claims} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/claims/${row.id}`)}>View</button>
                {row.status === 'draft' && (
                  <>
                    <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
                    <button className="btn btn-sm btn-success" onClick={() => handleSubmitClaim(row.id)} disabled={submitting === row.id}>
                      {submitting === row.id ? '...' : 'Submit'}
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
                  </>
                )}
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClaim ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Employee *</label>
                  <select required value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))} disabled={!!editingClaim}>
                    <option value="">Select employee</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Project</label>
                  <select value={form.project_id || ''} onChange={e => setForm(f => ({ ...f, project_id: e.target.value || null }))}>
                    <option value="">No project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Amount *</label>
                  <input type="number" required min="0.01" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as Category }))}>
                    {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Expense Date *</label>
                  <input type="date" required value={form.expense_date} onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Receipt URL</label>
                  <input type="text" value={form.receipt_url || ''} onChange={e => setForm(f => ({ ...f, receipt_url: e.target.value || null }))} />
                </div>
                {form.category === 'mileage' && (
                  <div className="form-group">
                    <label>Mileage (miles)</label>
                    <input type="number" min="1" value={form.mileage_miles || ''} onChange={e => setForm(f => ({ ...f, mileage_miles: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                )}
                <div className="form-group">
                  <label>Justification</label>
                  <textarea value={form.justification || ''} onChange={e => setForm(f => ({ ...f, justification: e.target.value || null }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting === 'form'}>
                  {submitting === 'form' ? 'Saving...' : (editingClaim ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}