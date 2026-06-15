import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_customers, create_loan_application, submit_loan_application, upload_application_document } from '../api-client'
import type { CustomerResponse, LoanApplicationCreate, DocumentCreate } from '../types'
import { PURPOSE_OPTIONS, CHANNEL_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types'
export default function SubmitPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<LoanApplicationCreate>({ customer_id: '', requested_amount: 50000, tenure_months: 12, purpose: 'other', channel: 'web' })
  const [docs, setDocs] = useState<{ type: DocumentCreate['document_type']; name: string; url: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_customers({ search, page_size: 10 })
        setCustomers(res.items)
      } catch { }
    }
    if (search) load()
  }, [search])
  const handleNext = () => {
    if (step === 1 && !form.customer_id) {
      setToast({ msg: 'Please select a customer', type: 'error' })
      return
    }
    if (step === 1 && (form.requested_amount < 10000 || form.requested_amount > 5000000)) {
      setToast({ msg: 'Amount must be between ₹10,000 and ₹50,00,000', type: 'error' })
      return
    }
    setStep(s => s + 1)
  }
  const handleSubmit = async () => {
    setSaving(true)
    try {
      const app = await create_loan_application(form)
      for (const d of docs) {
        await upload_application_document(app.id, { document_type: d.type, file_name: d.name, file_url: d.url, file_size: 1024 })
      }
      await submit_loan_application(app.id)
      setToast({ msg: 'Application submitted successfully', type: 'success' })
      setTimeout(() => navigate(`/applications/${app.id}`), 1000)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const handleSaveDraft = async () => {
    setSaving(true)
    try {
      const app = await create_loan_application({ ...form, is_draft: true })
      setToast({ msg: 'Draft saved', type: 'success' })
      setTimeout(() => navigate(`/applications/${app.id}`), 1000)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const addDoc = (type: DocumentCreate['document_type']) => {
    const name = `${type}_${Date.now()}.pdf`
    setDocs(d => [...d, { type, name, url: `/uploads/${name}` }])
  }
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/applications')}>← Back to Applications</a>
      <div className="wizard">
        <div className="wizard-steps">
          <div className={`wizard-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
            <div className="step-number">{step > 1 ? '✓' : '1'}</div>
            <div className="step-label">Customer & Amount</div>
          </div>
          <div className={`wizard-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
            <div className="step-number">{step > 2 ? '✓' : '2'}</div>
            <div className="step-label">Purpose Details</div>
          </div>
          <div className={`wizard-step ${step >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Documents</div>
          </div>
        </div>
        <div className="wizard-content">
          {step === 1 && (
            <>
              <h3 style={{ marginBottom: '1.5rem' }}>Customer & Loan Details</h3>
              <div className="form-group">
                <label className="form-label required">Search Customer</label>
                <input className="form-input" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} />
                {customers.length > 0 && !selectedCustomer && (
                  <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', marginTop: '0.5rem', maxHeight: '200px', overflow: 'auto' }}>
                    {customers.map(c => (
                      <div key={c.id} style={{ padding: '0.75rem', cursor: 'pointer', borderBottom: '1px solid var(--border-color)' }} onClick={() => { setSelectedCustomer(c); setForm(f => ({ ...f, customer_id: c.id })); setSearch(c.full_name) }}>
                        <div style={{ fontWeight: 500 }}>{c.full_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.email} • {c.customer_number}</div>
                      </div>
                    ))}
                  </div>
                )}
                {selectedCustomer && (
                  <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div><strong>{selectedCustomer.full_name}</strong> - {selectedCustomer.email}</div>
                    <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedCustomer(null); setForm(f => ({ ...f, customer_id: '' })); setSearch('') }}>Change</button>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label required">Requested Amount (₹)</label>
                <input type="number" className="form-input" min={10000} max={5000000} value={form.requested_amount} onChange={e => setForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tenure (Months)</label>
                <input type="number" className="form-input" min={3} max={84} value={form.tenure_months} onChange={e => setForm(f => ({ ...f, tenure_months: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Channel</label>
                <select className="form-input" value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value as LoanApplicationCreate['channel'] }))}>
                  {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h3 style={{ marginBottom: '1.5rem' }}>Loan Purpose</h3>
              <div className="form-group">
                <label className="form-label required">Purpose</label>
                <select className="form-input" value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value as LoanApplicationCreate['purpose'] }))}>
                  {PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose Details</label>
                <textarea className="form-input" rows={4} value={form.purpose_details ?? ''} onChange={e => setForm(f => ({ ...f, purpose_details: e.target.value }))} placeholder="Provide additional details about the loan purpose..." />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h3 style={{ marginBottom: '1.5rem' }}>Upload Documents</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                {DOCUMENT_TYPE_OPTIONS.slice(0, 6).map(type => (
                  <div key={type} style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>{type.replace('_', ' ')}</div>
                    {docs.find(d => d.type === type) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ color: 'var(--accent-green)' }}>✓</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Uploaded</span>
                        <button className="icon-btn danger" onClick={() => setDocs(d => d.filter(x => x.type !== type))}>×</button>
                      </div>
                    ) : (
                      <button className="btn btn-sm btn-secondary" onClick={() => addDoc(type)}>+ Upload</button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="wizard-actions">
            <div>
              {step > 1 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>Previous</button>}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {step < 3 && <button className="btn btn-secondary" onClick={handleSaveDraft} disabled={saving || !form.customer_id}>Save Draft</button>}
              {step < 3 && <button className="btn btn-primary" onClick={handleNext}>Next</button>}
              {step === 3 && <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Submit Application'}</button>}
            </div>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}