import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { search_qa, get_qa_sessions, create_qa_session, get_documents } from '../api-client'
import type { QASearchRequest, QASearchResponse, QASessionResponse, QASessionCreateRequest, DocumentResponse } from '../types'
import { REGULATORY_DOMAIN_OPTIONS } from '../types'

function QAPage() {
  const navigate = useNavigate()
  const [searchForm, setSearchForm] = useState<QASearchRequest>({
    question: '',
    max_results: 5
  })
  const [searchResult, setSearchResult] = useState<QASearchResponse | null>(null)
  const [sessions, setSessions] = useState<QASessionResponse[]>([])
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [selectedSession, setSelectedSession] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showSessionModal, setShowSessionModal] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      try {
        const [sessionsResponse, documentsResponse] = await Promise.all([
          get_qa_sessions(),
          get_documents()
        ])
        setSessions(sessionsResponse.items)
        setDocuments(documentsResponse.items)
      } catch (err) {
        setError((err as Error).message)
      }
    }
    loadData()
  }, [])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchForm.question.trim()) return
    
    setLoading(true)
    try {
      const result = await search_qa(searchForm)
      setSearchResult(result)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSession = async (data: QASessionCreateRequest) => {
    try {
      const newSession = await create_qa_session(data)
      setSessions(prev => [newSession, ...prev])
      setSelectedSession(newSession.id)
      setToast('Session created successfully')
      setShowSessionModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDomainChange = (domain: string, checked: boolean) => {
    const current = searchForm.regulatory_domains || []
    if (checked) {
      setSearchForm({
        ...searchForm,
        regulatory_domains: [...current, domain as any]
      })
    } else {
      setSearchForm({
        ...searchForm,
        regulatory_domains: current.filter(d => d !== domain)
      })
    }
  }

  const handleDocumentChange = (docId: string, checked: boolean) => {
    const current = searchForm.document_ids || []
    if (checked) {
      setSearchForm({
        ...searchForm,
        document_ids: [...current, docId]
      })
    } else {
      setSearchForm({
        ...searchForm,
        document_ids: current.filter(id => id !== docId)
      })
    }
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Q&A Search</h1>
        <button className="btn btn-primary" onClick={() => setShowSessionModal(true)}>
          New Session
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <form onSubmit={handleSearch}>
          <div className="form-group">
            <label className="form-label">Question *</label>
            <textarea 
              className="form-textarea"
              value={searchForm.question}
              onChange={(e) => setSearchForm({...searchForm, question: e.target.value})}
              placeholder="Ask a question about your documents..."
              required
              rows={3}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Session</label>
            <select 
              className="form-select"
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
            >
              <option value="">Select a session (optional)</option>
              {sessions.map(session => (
                <option key={session.id} value={session.id}>{session.title}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Regulatory Domains</label>
            <div className="checkbox-group">
              {REGULATORY_DOMAIN_OPTIONS.map(domain => (
                <div key={domain} className="checkbox-item">
                  <input 
                    type="checkbox"
                    id={`domain-${domain}`}
                    checked={searchForm.regulatory_domains?.includes(domain) || false}
                    onChange={(e) => handleDomainChange(domain, e.target.checked)}
                  />
                  <label htmlFor={`domain-${domain}`}>{domain.replace(/_/g, ' ')}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Specific Documents</label>
            <div className="checkbox-group">
              {documents.slice(0, 10).map(doc => (
                <div key={doc.id} className="checkbox-item">
                  <input 
                    type="checkbox"
                    id={`doc-${doc.id}`}
                    checked={searchForm.document_ids?.includes(doc.id) || false}
                    onChange={(e) => handleDocumentChange(doc.id, e.target.checked)}
                  />
                  <label htmlFor={`doc-${doc.id}`}>{doc.title}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Max Results</label>
            <input 
              className="form-input"
              type="number"
              min="1"
              max="20"
              value={searchForm.max_results || 5}
              onChange={(e) => setSearchForm({...searchForm, max_results: Number(e.target.value)})}
              style={{ width: '120px' }}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Ask Question'}
          </button>
        </form>
      </div>

      {searchResult && (
        <div className="qa-results">
          <div className="qa-answer">
            <h3>Answer</h3>
            <p>{searchResult.answer}</p>
            <div style={{ marginTop: '16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Confidence: {(searchResult.confidence_score * 100).toFixed(1)}% • 
              Processing time: {searchResult.processing_time_ms}ms
            </div>
          </div>

          {searchResult.citations.length > 0 && (
            <div className="qa-citations">
              <h4>Citations</h4>
              {searchResult.citations.map((citation, index) => (
                <div key={index} className="citation-item">
                  <div className="citation-meta">
                    <strong 
                      style={{ cursor: 'pointer', color: 'var(--primary-color)' }}
                      onClick={() => navigate(`/documents/${citation.document_id}`)}
                    >
                      {citation.document_title}
                    </strong>
                    <span>Page {citation.page_number}</span>
                    <span>Relevance: {(citation.relevance_score * 100).toFixed(1)}%</span>
                  </div>
                  <div>{citation.text_snippet}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showSessionModal && (
        <CreateSessionModal 
          onSubmit={handleCreateSession}
          onClose={() => setShowSessionModal(false)}
        />
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}

function CreateSessionModal({ onSubmit, onClose }: { onSubmit: (data: QASessionCreateRequest) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<QASessionCreateRequest>({
    title: '',
    description: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) return
    onSubmit(formData)
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Create Q&A Session</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input 
                className="form-input"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="Session name..."
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Optional description..."
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default QAPage