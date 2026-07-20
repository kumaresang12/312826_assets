import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_knowledge_articles, create_knowledge_article, update_knowledge_article, delete_knowledge_article } from '../api-client'
import type { KnowledgeArticleResponse, KnowledgeArticleListParams, KnowledgeArticleRequest, KnowledgeArticleUpdateRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, ARTICLE_STATUS_OPTIONS } from '../types'

export default function KnowledgeBasePage() {
  const [articles, setArticles] = useState<KnowledgeArticleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticleResponse | null>(null)
  const [createForm, setCreateForm] = useState<KnowledgeArticleRequest>({
    title: '',
    content: '',
    category: 'Technical',
    tags: [],
    status: 'DRAFT'
  })
  const [editForm, setEditForm] = useState<KnowledgeArticleUpdateRequest | null>(null)
  const [filters, setFilters] = useState<KnowledgeArticleListParams>({})
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [tagInput, setTagInput] = useState('')
  const [editTagInput, setEditTagInput] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_knowledge_articles(filters)
      setArticles(data.articles)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newArticle = await create_knowledge_article(createForm)
      setArticles([newArticle, ...articles])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        content: '',
        category: 'Technical',
        tags: [],
        status: 'DRAFT'
      })
      setTagInput('')
      setToast('Article created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedArticle || !editForm) return
    try {
      const updatedArticle = await update_knowledge_article(selectedArticle.id, editForm)
      setArticles(articles.map(a => a.id === selectedArticle.id ? updatedArticle : a))
      setShowEditModal(false)
      setSelectedArticle(null)
      setEditForm(null)
      setEditTagInput('')
      setToast('Article updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return
    try {
      await delete_knowledge_article(id)
      setArticles(articles.filter(a => a.id !== id))
      setToast('Article deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (article: KnowledgeArticleResponse) => {
    setSelectedArticle(article)
    setEditForm({
      title: article.title,
      content: article.content,
      category: article.category,
      tags: [...article.tags],
      status: article.status
    })
    setShowEditModal(true)
  }

  const handleFilterChange = (key: keyof KnowledgeArticleListParams, value: any) => {
    setFilters({ ...filters, [key]: value })
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce)
    }
    const timeout = setTimeout(() => {
      handleFilterChange('search', value)
    }, 300)
    setSearchDebounce(timeout)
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

  const handleCreateTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTag(createForm.tags || [], (tags) => setCreateForm({...createForm, tags}), tagInput, setTagInput)
    }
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

  const columns = [
    {
      key: 'title' as keyof KnowledgeArticleResponse,
      header: 'Title',
      render: (value: any, row: KnowledgeArticleResponse) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/knowledge-base/${row.id}`)}
        >
          {value}
        </button>
      )
    },
    { key: 'category' as keyof KnowledgeArticleResponse, header: 'Category' },
    {
      key: 'status' as keyof KnowledgeArticleResponse,
      header: 'Status',
      render: (value: any) => getStatusBadge(value)
    },
    { key: 'view_count' as keyof KnowledgeArticleResponse, header: 'Views' },
    {
      key: 'updated_at' as keyof KnowledgeArticleResponse,
      header: 'Updated',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof KnowledgeArticleResponse,
      header: 'Actions',
      render: (value: any, row: KnowledgeArticleResponse) => (
        <div style={{ display: 'flex', gap: '5px' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading knowledge base...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Knowledge Base</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Article
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={e => handleFilterChange('category', e.target.value || undefined)}
            >
              <option value="">All</option>
              {TICKET_CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={e => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {ARTICLE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search articles..."
              onChange={e => handleSearchChange(e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadData}>
              Retry
            </button>
          </div>
        </div>
      )}

      <DataTable data={articles} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Article</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group required">
                  <label>Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={e => setCreateForm({...createForm, title: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group required">
                  <label>Content</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.content}
                    onChange={e => setCreateForm({...createForm, content: e.target.value})}
                    required
                    rows={10}
                  />
                </div>

                <div className="form-group required">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={e => setCreateForm({...createForm, category: e.target.value as any})}
                    required
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tags</label>
                  <div className="tag-input">
                    {(createForm.tags || []).map(tag => (
                      <span key={tag} className="tag">
                        {tag}
                        <button
                          type="button"
                          className="tag-remove"
                          onClick={() => removeTag(createForm.tags || [], (tags) => setCreateForm({...createForm, tags}), tag)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      type="text"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyPress={handleCreateTagKeyPress}
                      placeholder="Add tag and press Enter"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-select"
                    value={createForm.status || 'DRAFT'}
                    onChange={e => setCreateForm({...createForm, status: e.target.value as any})}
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
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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