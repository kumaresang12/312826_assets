import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import type { FAQResponse, FAQCreateRequest, FAQUpdateRequest } from '../types';
import { get_faqs, create_faq, update_faq, delete_faq } from '../api-client';
import type { FAQListParams } from '../api-client';

export default function FAQListPage() {
  const [faqs, setFaqs] = useState<FAQResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [editingFaq, setEditingFaq] = useState<FAQResponse | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [createForm, setCreateForm] = useState<FAQCreateRequest>({
    question: '',
    answer: '',
    category: '',
    is_published: false
  });
  const [editForm, setEditForm] = useState<FAQUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  const fetchFAQs = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: FAQListParams = {
        page: currentPage,
        page_size: 10
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter !== null && statusFilter !== '') {
        params.is_published = statusFilter === 'true';
      }
      const response = await get_faqs(params);
      setFaqs(response.items);
      setTotalPages(response.pagination.total_pages);
      const uniqueCategories = [...new Set(response.items.map(f => f.category))];
      setCategories(prev => {
        const combined = [...new Set([...prev, ...uniqueCategories])];
        return combined;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFAQs();
  }, [currentPage, searchTerm, categoryFilter, statusFilter]);

  const handleCreateFAQ = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_faq(createForm);
      setToast('FAQ created successfully');
      setShowCreateModal(false);
      setCreateForm({ question: '', answer: '', category: '', is_published: false });
      fetchFAQs();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditFAQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq) return;
    try {
      await update_faq(editingFaq.id, editForm);
      setToast('FAQ updated successfully');
      setShowEditModal(false);
      setEditingFaq(null);
      setEditForm({});
      fetchFAQs();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteFAQ = async (id: string) => {
    if (!window.confirm('Delete this FAQ?')) return;
    try {
      await delete_faq(id);
      setToast('FAQ deleted successfully');
      fetchFAQs();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRowExpand = (id: string) => {
    setExpandedRowId(expandedRowId === id ? null : id);
  };

  const openEditModal = (faq: FAQResponse) => {
    setEditingFaq(faq);
    setEditForm({
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      is_published: faq.is_published
    });
    setShowEditModal(true);
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <Layout>
      <div className="faq-page">
        {toast && (
          <div style={{
            position: 'fixed',
            top: 'calc(var(--topbar-height) + var(--space-4))',
            right: 'var(--space-6)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-surface)',
            color: 'var(--color-secondary)',
            borderRadius: 'var(--radius-sm)',
            zIndex: 1000,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}>
            {toast}
          </div>
        )}
        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--space-6)',
          paddingBottom: 'var(--space-4)'
        }}>
          <h1 style={{
            fontFamily: 'var(--font-family-primary)',
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 600,
            color: 'var(--color-accent)'
          }}>FAQs</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--color-secondary)',
              fontFamily: 'var(--font-family-primary)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Add FAQ
          </button>
        </div>
        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-3)',
          padding: '0 var(--space-6)',
          marginBottom: 'var(--space-4)',
          flexWrap: 'wrap'
        }}>
          <input
            type="text"
            placeholder="Search FAQs..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            style={{
              flex: 1,
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-family-primary)',
              fontSize: 'var(--font-size-sm)',
              outline: 'none'
            }}
          />
          <select
            value={categoryFilter || ''}
            onChange={(e) => { setCategoryFilter(e.target.value || null); setCurrentPage(1); }}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-family-primary)',
              fontSize: 'var(--font-size-sm)',
              background: 'var(--color-secondary)',
              minWidth: '150px'
            }}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={statusFilter || ''}
            onChange={(e) => { setStatusFilter(e.target.value || null); setCurrentPage(1); }}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-family-primary)',
              fontSize: 'var(--font-size-sm)',
              background: 'var(--color-secondary)',
              minWidth: '150px'
            }}
          >
            <option value="">All Status</option>
            <option value="true">Published</option>
            <option value="false">Draft</option>
          </select>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            margin: '0 var(--space-6) var(--space-4)'
          }}>
            {error}
          </div>
        )}
        <div className="data-table-wrapper" style={{ padding: '0 var(--space-6)' }}>
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          )}
          {!isLoading && faqs.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-primary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No FAQs yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Try adjusting your filters or create your first one to get started.
              </p>
            </div>
          )}
          {!isLoading && faqs.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontFamily: 'var(--font-family-primary)',
                fontSize: 'var(--font-size-sm)'
              }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ textAlign: 'left', padding: 'var(--space-3)', color: 'var(--color-primary)', fontWeight: 500 }}>Question</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-3)', color: 'var(--color-primary)', fontWeight: 500 }}>Category</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-3)', color: 'var(--color-primary)', fontWeight: 500 }}>Status</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-3)', color: 'var(--color-primary)', fontWeight: 500 }}>Views</th>
                    <th style={{ textAlign: 'right', padding: 'var(--space-3)', color: 'var(--color-primary)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {faqs.map(faq => (
                    <>
                      <tr
                        key={faq.id}
                        onClick={() => handleRowExpand(faq.id)}
                        style={{
                          borderBottom: expandedRowId === faq.id ? 'none' : '1px solid var(--color-border)',
                          cursor: 'pointer',
                          background: expandedRowId === faq.id ? 'var(--color-light)' : 'transparent'
                        }}
                      >
                        <td style={{ padding: 'var(--space-3)', color: 'var(--color-accent)' }}>
                          {faq.question.length > 50 ? faq.question.slice(0, 50) + '...' : faq.question}
                        </td>
                        <td style={{ padding: 'var(--space-3)' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: 'var(--space-1) var(--space-2)',
                            background: 'var(--color-light)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-accent)'
                          }}>
                            {faq.category}
                          </span>
                        </td>
                        <td style={{ padding: 'var(--space-3)' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: 'var(--space-1) var(--space-2)',
                            background: faq.is_published ? '#10B981' : '#6B7280',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-secondary)'
                          }}>
                            {faq.is_published ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td style={{ padding: 'var(--space-3)', color: 'var(--color-primary)' }}>
                          {faq.view_count}
                        </td>
                        <td style={{ padding: 'var(--space-3)', textAlign: 'right' }}>
                          <button
                            onClick={(e) => { e.stopPropagation(); openEditModal(faq); }}
                            style={{
                              padding: 'var(--space-1) var(--space-2)',
                              marginRight: 'var(--space-2)',
                              background: 'none',
                              border: '1px solid var(--color-border)',
                              borderRadius: 'var(--radius-sm)',
                              cursor: 'pointer',
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-accent)'
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteFAQ(faq.id); }}
                            style={{
                              padding: 'var(--space-1) var(--space-2)',
                              background: 'none',
                              border: '1px solid #FCA5A5',
                              borderRadius: 'var(--radius-sm)',
                              cursor: 'pointer',
                              fontSize: 'var(--font-size-xs)',
                              color: '#DC2626'
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                      {expandedRowId === faq.id && (
                        <tr key={`${faq.id}-expanded`} style={{ background: 'var(--color-light)' }}>
                          <td colSpan={5} style={{
                            padding: 'var(--space-4)',
                            borderBottom: '1px solid var(--color-border)'
                          }}>
                            <div style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-sm)', lineHeight: 1.6 }}>
                              <strong style={{ color: 'var(--color-accent)' }}>Answer:</strong>
                              <p style={{ marginTop: 'var(--space-2)' }}>{faq.answer}</p>
                              {faq.tags && faq.tags.length > 0 && (
                                <div style={{ marginTop: 'var(--space-3)' }}>
                                  <strong style={{ color: 'var(--color-accent)' }}>Tags:</strong>
                                  <div style={{ display: 'flex', gap: 'var(--space-1)', marginTop: 'var(--space-1)', flexWrap: 'wrap' }}>
                                    {faq.tags.map(tag => (
                                      <span key={tag} style={{
                                        padding: 'var(--space-1) var(--space-2)',
                                        background: 'var(--color-secondary)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-sm)',
                                        fontSize: 'var(--font-size-xs)'
                                      }}>
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: 'var(--space-6)'
          }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                fontSize: 'var(--font-size-sm)'
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                fontSize: 'var(--font-size-sm)'
              }}
            >
              Next
            </button>
          </div>
        )}
        {showCreateModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: 'var(--color-secondary)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflow: 'auto'
            }}>
              <h2 style={{
                fontFamily: 'var(--font-family-primary)',
                fontSize: 'var(--font-size-lg)',
                fontWeight: 600,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-4)'
              }}>Add FAQ</h2>
              <form onSubmit={handleCreateFAQ}>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Question *
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.question}
                    onChange={(e) => setCreateForm({ ...createForm, question: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Answer *
                  </label>
                  <textarea
                    required
                    value={createForm.answer}
                    onChange={(e) => setCreateForm({ ...createForm, answer: e.target.value })}
                    rows={4}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)',
                      resize: 'vertical'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-accent)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={createForm.is_published || false}
                      onChange={(e) => setCreateForm({ ...createForm, is_published: e.target.checked })}
                    />
                    Published
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-secondary)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--color-secondary)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500
                    }}
                  >
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {showEditModal && editingFaq && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: 'var(--color-secondary)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflow: 'auto'
            }}>
              <h2 style={{
                fontFamily: 'var(--font-family-primary)',
                fontSize: 'var(--font-size-lg)',
                fontWeight: 600,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-4)'
              }}>Edit FAQ</h2>
              <form onSubmit={handleEditFAQ}>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Question
                  </label>
                  <input
                    type="text"
                    value={editForm.question || ''}
                    onChange={(e) => setEditForm({ ...editForm, question: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Answer
                  </label>
                  <textarea
                    value={editForm.answer || ''}
                    onChange={(e) => setEditForm({ ...editForm, answer: e.target.value })}
                    rows={4}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)',
                      resize: 'vertical'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    Category
                  </label>
                  <input
                    type="text"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-family-primary)',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-accent)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={editForm.is_published || false}
                      onChange={(e) => setEditForm({ ...editForm, is_published: e.target.checked })}
                    />
                    Published
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => { setShowEditModal(false); setEditingFaq(null); setEditForm({}); }}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-secondary)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--color-secondary)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500
                    }}
                  >
                    Update
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}