import { useState, useEffect } from 'react'
import { list_batches, create_batch, update_batch, delete_batch, list_programs } from '../api-client'
import type { Batch, BatchCreate, BatchListParams, Program } from '../types'
import { BATCH_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<BatchListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Batch | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<BatchCreate>({ name: '', code: '', program_id: '', start_date: '', end_date: '', capacity: 30, status: 'upcoming' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [batchRes, progRes] = await Promise.all([list_batches(filters), list_programs({ page_size: 100 })])
      setBatches(batchRes.data)
      setTotal(batchRes.meta.total)
      setTotalPages(batchRes.meta.total_pages)
      setPrograms(progRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) { await update_batch(editing.id, form); setToast('Batch updated') }
      else { await create_batch(form); setToast('Batch created') }
      setShowModal(false); setEditing(null); setForm({ name: '', code: '', program_id: '', start_date: '', end_date: '', capacity: 30, status: 'upcoming' }); loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this batch?')) return
    try { await delete_batch(id); setToast('Batch deleted'); loadData() } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (b: Batch) => {
    setEditing(b)
    setForm({ name: b.name, code: b.code, program_id: b.program_id, start_date: b.start_date, end_date: b.end_date, capacity: b.capacity, status: b.status, coordinator_id: b.coordinator_id, notes: b.notes })
    setShowModal(true)
  }
  const columns: Column<Batch>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'program_name', header: 'Program', render: v => v || '-' },
    { key: 'start_date', header: 'Start' },
    { key: 'enrolled_count', header: 'Enrolled', render: (v, r) => `${v}/${r.capacity}` },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : v === 'completed' ? 'primary' : v === 'upcoming' ? 'info' : 'secondary'}`}>{String(v)}</span> },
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
        <div><h2 className="page-title">Batches</h2><p className="page-subtitle">{total} total batches</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', code: '', program_id: programs[0]?.id || '', start_date: '', end_date: '', capacity: 30, status: 'upcoming' }); setShowModal(true) }}>+ Add Batch</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as BatchListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {BATCH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.program_id || ''} onChange={e => setFilters({ ...filters, program_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Programs</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <DataTable data={batches} columns={columns} loading={loading} emptyMessage="No batches found" />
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
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Batch' : 'Add Batch'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Code</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="input-group"><label className="input-label required">Program</label>
                <select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}>
                  <option value="">Select Program</option>
                  {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Start Date</label><input className="input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">End Date</label><input className="input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Capacity</label><input className="input" type="number" value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} /></div>
                <div className="input-group"><label className="input-label">Status</label>
                  <select className="input" value={form.status || 'upcoming'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {BATCH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="input-group"><label className="input-label">Notes</label><textarea className="input" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}