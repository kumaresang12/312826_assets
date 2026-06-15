import { useState, useEffect } from 'react'
import { list_programs, create_program, update_program, delete_program, list_departments } from '../api-client'
import type { Program, ProgramCreate, ProgramListParams, Department } from '../types'
import { PROGRAM_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ProgramListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Program | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<ProgramCreate>({ code: '', name: '', duration_months: 12, status: 'active' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [progRes, deptRes] = await Promise.all([list_programs(filters), list_departments({ page_size: 100 })])
      setPrograms(progRes.data)
      setTotal(progRes.meta.total)
      setTotalPages(progRes.meta.total_pages)
      setDepartments(deptRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) { await update_program(editing.id, form); setToast('Program updated') }
      else { await create_program(form); setToast('Program created') }
      setShowModal(false); setEditing(null); setForm({ code: '', name: '', duration_months: 12, status: 'active' }); loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this program?')) return
    try { await delete_program(id); setToast('Program deleted'); loadData() } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (p: Program) => {
    setEditing(p)
    setForm({ code: p.code, name: p.name, description: p.description, department_id: p.department_id, duration_months: p.duration_months, total_credits: p.total_credits, status: p.status })
    setShowModal(true)
  }
  const columns: Column<Program>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department_name', header: 'Department', render: v => v || '-' },
    { key: 'duration_months', header: 'Duration', render: v => `${v} months` },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : 'secondary'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(r)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Programs</h2><p className="page-subtitle">{total} total programs</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ code: '', name: '', duration_months: 12, status: 'active' }); setShowModal(true) }}>+ Add Program</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ProgramListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {PROGRAM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={programs} columns={columns} loading={loading} emptyMessage="No programs found" />
      <div className="pagination">
        <div className="pagination-info">Page {filters.page} of {totalPages}</div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <button className="pagination-btn" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Program' : 'Add Program'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Code</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="input-group"><label className="input-label">Description</label><textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Department</label>
                  <select className="input" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value || undefined })}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label required">Duration (months)</label><input className="input" type="number" value={form.duration_months} onChange={e => setForm({ ...form, duration_months: Number(e.target.value) })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Total Credits</label><input className="input" type="number" value={form.total_credits || ''} onChange={e => setForm({ ...form, total_credits: Number(e.target.value) || undefined })} /></div>
                <div className="input-group"><label className="input-label">Status</label>
                  <select className="input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {PROGRAM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}