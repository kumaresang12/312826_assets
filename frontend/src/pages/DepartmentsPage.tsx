import { useState, useEffect } from 'react'
import { list_departments, create_department, update_department, delete_department } from '../api-client'
import type { Department, DepartmentCreate, DepartmentUpdate, DepartmentListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DepartmentListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<DepartmentCreate>({ name: '', code: '' })
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_departments(filters)
      setDepartments(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) {
        await update_department(editing.id, form as DepartmentUpdate)
        setToast('Department updated')
      } else {
        await create_department(form)
        setToast('Department created')
      }
      setShowModal(false)
      setEditing(null)
      setForm({ name: '', code: '' })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleEdit = (dept: Department) => {
    setEditing(dept)
    setForm({ name: dept.name, code: dept.code })
    setShowModal(true)
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this department?')) return
    try { await delete_department(id); setToast('Department deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<Department>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(r)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Departments</h2><p className="page-subtitle">{total} total departments</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', code: '' }); setShowModal(true) }}>+ Add Department</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
      </div>
      <DataTable data={departments} columns={columns} loading={loading} emptyMessage="No departments found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit' : 'Add'} Department</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Code *</label>
                <input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}