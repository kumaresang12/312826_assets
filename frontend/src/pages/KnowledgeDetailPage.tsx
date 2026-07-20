import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_knowledge_article, update_knowledge_article } from '../api-client'
import type { KnowledgeArticleResponse, KnowledgeArticleUpdateRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, ARTICLE_STATUS_OPTIONS } from '../types'

export default function KnowledgeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [article, setArticle] = useState<KnowledgeArticleResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<KnowledgeArticleUpdateRequest | null>(null)
  const [editTagInput, setEditTagInput] = useState('')

  useEffect(() => {
    if (id) {
      loadArticle(id)
    }
  }, [id])

  const loadArticle = async (articleId: string) => {
    try {
      setLoading(true)
      const data = await get_knowledge_article(articleId)
      setArticle(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!article || !editForm) return
    try {
      const updatedArticle = await update_knowledge_article(article.id, editForm)
      setArticle(updatedArticle)
      setShowEditModal(false)
      setEditForm(null)
      setEditTagInput('')
      setToast('Article updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = () => {
    if (!article) return
    setEditForm({
      title: article.title,
      content: article.content,
      category: article.category,
      tags: [...article.tags],
      status: article.status
    })
    setShowEditModal(true)
  }

  const addTag = (tags: string[], setTags: (tags: string[]) => void, input: string, setInput: (input: string) => void) => {
    if (input.trim() && !tags.includes(input.trim())) {
      setTags([...tags, input.trim()])
      setInput('')
    }
  }

  const removeTag = (tags: string[], setTags: (tags: string[]) => void, tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  const handleEditTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (editForm) {
        addTag(editForm.tags || [], (tags) => setEditForm({...editForm, tags}), editTagInput, setEditTagInput)
      }
    }
  }

  const getStatusBadge = (status: string) => {
    const className = `badge badge-${status.toLowerCase()}`
    return <span className={className}>{status}</span>
  }

  if (loading) {
    return <div className="loading">Loading article...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading article: {error}</p>
          <button className="btn btn-primary" onClick={() => id && loadArticle(id)}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Article not found</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Knowledge Article</h1>
        <div className="actions-bar">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{article.title}</h3>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Title</div>
              <div className="detail-value">{article.title}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{article.category}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusBadge(article.status)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">View Count</div>
              <div className="detail-value">{article.view_count}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(article.created_at).toLocaleString()}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(article.updated_at).toLocaleString()}</div>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <div className="detail-label">Tags</div>
            <div className="detail-value">
              {article.tags.length > 0 ? (
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  {article.tags.map(tag => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                </div>
              ) : (
                'No tags'
              )}
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <div className="detail-label">Content</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap', background: 'var(--background)', padding: '15px', borderRadius: '6px' }}>
              {article.content}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Article</h3>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={e => setEditForm({...editForm, title: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Content</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.content || ''}
                    onChange={e => setEditForm({...editForm, content: e.target.value})}
                    rows={10}
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={editForm.category || ''}
                    onChange={e => setEditForm({...editForm, category: e.target.value as any})}
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tags</label>
                  <div className="tag-input">
                    {(editForm.tags || []).map(tag => (
                      <span key={tag} className="tag">
                        {tag}
                        <button
                          type="button"
                          className="tag-remove"
                          onClick={() => removeTag(editForm.tags || [], (tags) => setEditForm({...editForm, tags}), tag)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      type="text"
                      value={editTagInput}
                      onChange={e => setEditTagInput(e.target.value)}
                      onKeyPress={handleEditTagKeyPress}
                      placeholder="Add tag and press Enter"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    {ARTICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '10px' }}>×</button>
        </div>
      )}
    </div>
  )
}