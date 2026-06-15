import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client'
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types'
import { CUSTOMER_STATUS_OPTIONS, KYC_STATUS_OPTIONS, GENDER_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function CustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 })
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null)
  const [form, setForm] = useState<CustomerCreate>({ full_name: '', email: '', mobile_number: '', date_of_birth: '' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const loadData = async (p: CustomerListParams) => {
    setLoading(true)
    try {
      const res = await list_customers(p)
      setCustomers(res.items)
      setTotal(res.total)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce)
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: v, page: 1 })), 300))
  }
  const handleCreate = async () => {
    setSaving(true)
    try {
      await create_customer(form)
      setShowModal(false)
      setForm({ full_name: '', email: '', mobile_number: '', date_of_birth: '' })
      loadData(filters)
      setToast({ msg: 'Customer created', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const handleUpdate = async () => {
    if (!editItem) return
    setSaving(true)
    try {
      const upd: CustomerUpdate = { full_name: form.full_name, email: form.email, mobile_number: form.mobile_number }
      await update_customer(editItem.id, upd)
      setEditItem(null)
      setShowModal(false)
      loadData(filters)
      setToast({ msg: 'Customer updated', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this customer?')) return
    try {
      await delete_customer(id)
      loadData(filters)
      setToast({ msg: 'Customer deleted', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    }
  }
  const openEdit = (c: CustomerResponse) => {
    setEditItem(c)
    setForm({ full_name: c.full_name, email: c.email, mobile_number: '', date_of_birth: c.date_of_birth })
    setShowModal(true)
  }
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile_number_masked', header: 'Mobile' },
    { key: 'kyc_status', header: 'KYC', render: v => <span className={`pill pill-${v === 'verified' ? 'green' : v === 'rejected' ? 'red' : 'yellow'}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v === 'active' ? 'green' : v === 'blocked' ? 'red' : 'gray'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-row">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row) }}>✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row.id) }}>🗑️</button>
      </div>
    )}
  ]
  const totalPages = Math.ceil(total / 20)
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ full_name: '', email: '', mobile_number: '', date_of_birth: '' }); setShowModal(true) }}>+ Add Customer</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name, email, mobile..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status ?? ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as CustomerListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">KYC Status</label>
          <select className="input" value={filters.kyc_status ?? ''} onChange={e => setFilters(f => ({ ...f, kyc_status: e.target.value as CustomerListParams['kyc_status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        <DataTable data={customers} columns={columns} loading={loading} onRowClick={row => navigate(`/customers/${row.id}/kyc`)} />
        <div className="pagination">
          <span className="pagination-info">Showing {customers.length} of {total}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); setFilters(f => ({ ...f, page: page - 1 })) }}>Prev</button>
            <span style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages || 1}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); setFilters(f => ({ ...f, page: page + 1 })) }}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input className="form-input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Mobile Number</label>
                <input className="form-input" maxLength={10} value={form.mobile_number} onChange={e => setForm(f => ({ ...f, mobile_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-input" value={form.gender ?? ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as CustomerCreate['gender'] || undefined }))}>
                  <option value="">Select</option>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-input" value={form.employment_type ?? ''} onChange={e => setForm(f => ({ ...f, employment_type: e.target.value as CustomerCreate['employment_type'] || undefined }))}>
                  <option value="">Select</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Income</label>
                <input type="number" className="form-input" value={form.monthly_income ?? ''} onChange={e => setForm(f => ({ ...f, monthly_income: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={editItem ? handleUpdate : handleCreate}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}