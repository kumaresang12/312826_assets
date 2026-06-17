import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS, COVERAGE_TYPE_OPTIONS } from '../types';
export default function PolicyholdersPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PolicyholderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate>({
    first_name: '', last_name: '', date_of_birth: '', email: '',
    coverage_type: 'individual', coverage_start_date: '',
  });
  const loadData = async (params: PolicyholderListParams) => {
    setLoading(true);
    try {
      const res = await list_policyholders({ ...params, page, page_size: 20 });
      setData(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_policyholder(form);
      setShowCreate(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', email: '', coverage_type: 'individual', coverage_start_date: '' });
      setToast('Policyholder created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: PolicyholderUpdate = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        coverage_type: form.coverage_type,
      };
      await update_policyholder(editItem.id, updateData);
      setShowEdit(false);
      setEditItem(null);
      setToast('Policyholder updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this policyholder?')) return;
    try {
      await delete_policyholder(id);
      setToast('Policyholder deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: PolicyholderResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name,
      last_name: item.last_name,
      date_of_birth: item.date_of_birth,
      email: item.email,
      phone: item.phone || '',
      coverage_type: item.coverage_type,
      coverage_start_date: item.coverage_start_date,
    });
    setShowEdit(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PolicyholderResponse>[] = [
    { key: 'member_id', header: 'Member ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'coverage_type', header: 'Coverage' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'created_at', header: 'Created', render: (v) => (v as string).split('T')[0] },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Policyholder</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by name or member ID..."
            onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as PolicyholderListParams['status'] || undefined })); }}>
            <option value="">All Status</option>
            {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.coverage_type || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, coverage_type: e.target.value as PolicyholderListParams['coverage_type'] || undefined })); }}>
            <option value="">All Coverage</option>
            {COVERAGE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">No policyholders found</div>
        ) : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="icon-btn" title="View" onClick={() => navigate(`/policyholders/${row.id}`)}>👁️</button>
                  <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                  <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {data.length} of {total} policyholders</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Policyholder</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name}
                    onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth}
                    onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={form.phone || ''}
                  onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Coverage Type</label>
                  <select className="form-select" value={form.coverage_type}
                    onChange={e => setForm({ ...form, coverage_type: e.target.value as PolicyholderCreate['coverage_type'] })}>
                    {COVERAGE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Coverage Start</label>
                  <input type="date" className="form-input" value={form.coverage_start_date}
                    onChange={e => setForm({ ...form, coverage_start_date: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Deductible</label>
                  <input type="number" className="form-input" value={form.annual_deductible || ''}
                    onChange={e => setForm({ ...form, annual_deductible: Number(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Out of Pocket Max</label>
                  <input type="number" className="form-input" value={form.out_of_pocket_max || ''}
                    onChange={e => setForm({ ...form, out_of_pocket_max: Number(e.target.value) || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name}
                    onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''}
                    onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Coverage Type</label>
                <select className="form-select" value={form.coverage_type}
                  onChange={e => setForm({ ...form, coverage_type: e.target.value as PolicyholderCreate['coverage_type'] })}>
                  {COVERAGE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}