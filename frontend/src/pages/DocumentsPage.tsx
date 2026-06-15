import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { list_student_documents, upload_student_document, get_student } from '../api-client'
import type { Document, DocumentCreate, Student } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<Student | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<DocumentCreate>({ document_type: 'other', name: '', file_url: '', file_size: 0, mime_type: '' })
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [s, d] = await Promise.all([get_student(id), list_student_documents(id)])
        setStudent(s)
        setDocuments(d.data)
      } catch (e) { setToast((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleSubmit = async () => {
    if (!id) return
    try {
      await upload_student_document(id, form)
      setToast('Document uploaded')
      setShowModal(false)
      const d = await list_student_documents(id)
      setDocuments(d.data)
    } catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<Document>[] = [
    { key: 'name', header: 'Name' },
    { key: 'document_type', header: 'Type', render: v => <span className="badge primary">{String(v)}</span> },
    { key: 'file_size', header: 'Size', render: v => `${(Number(v) / 1024).toFixed(1)} KB` },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
  ]
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h2 className="page-title">Documents for {student?.first_name} {student?.last_name}</h2>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Upload Document</button>
      </div>
      <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found" />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="input-group">
                <label className="input-label required">Document Name</label>
                <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label required">Document Type</label>
                <select className="input" value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value as typeof form.document_type })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label required">File URL</label>
                <input className="input" value={form.file_url} onChange={e => setForm({ ...form, file_url: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label className="input-label required">File Size (bytes)</label>
                  <input className="input" type="number" value={form.file_size} onChange={e => setForm({ ...form, file_size: Number(e.target.value) })} />
                </div>
                <div className="input-group">
                  <label className="input-label required">MIME Type</label>
                  <input className="input" value={form.mime_type} onChange={e => setForm({ ...form, mime_type: e.target.value })} placeholder="application/pdf" />
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Description</label>
                <textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Upload</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}