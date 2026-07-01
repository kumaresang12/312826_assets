import { useState, useEffect } from 'react';
import { BASE, list_documents, list_faqs, view_document, download_document } from '../api-client';
import type { DocumentResponse, FAQResponse, DocumentCategory, FAQCategory, PaginationMeta } from '../types';

interface UserGuidePageProps {
  initialTab?: DocumentCategory;
}

export default function UserGuidePageid7155303Page({ initialTab = 'user_guide' }: UserGuidePageProps) {
  const [activeDocumentTab, setActiveDocumentTab] = useState<DocumentCategory>(initialTab);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [docPagination, setDocPagination] = useState<PaginationMeta | null>(null);
  const [docPage, setDocPage] = useState(1);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  const [activeFaqCategory, setActiveFaqCategory] = useState<FAQCategory>('general');
  const [faqs, setFaqs] = useState<FAQResponse[]>([]);
  const [faqLoading, setFaqLoading] = useState(false);
  const [faqError, setFaqError] = useState<string | null>(null);
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const PAGE_SIZE = 6;

  useEffect(() => {
    const loadDocuments = async () => {
      setDocLoading(true);
      setDocError(null);
      try {
        const response = await list_documents({ category: activeDocumentTab, page: docPage, page_size: PAGE_SIZE });
        if (docPage === 1) {
          setDocuments(response.items);
        } else {
          setDocuments(prev => [...prev, ...response.items]);
        }
        setDocPagination(response.pagination);
      } catch (e) {
        setDocError((e as Error).message);
      } finally {
        setDocLoading(false);
      }
    };
    loadDocuments();
  }, [activeDocumentTab, docPage]);

  useEffect(() => {
    const loadFaqs = async () => {
      setFaqLoading(true);
      setFaqError(null);
      try {
        const response = await list_faqs({ category: activeFaqCategory, page_size: 20 });
        setFaqs(response.items);
        if (response.items.length > 0) {
          setExpandedFaqId(response.items[0].id);
        }
      } catch (e) {
        setFaqError((e as Error).message);
      } finally {
        setFaqLoading(false);
      }
    };
    loadFaqs();
  }, [activeFaqCategory]);

  const handleTabChange = (tab: DocumentCategory) => {
    setActiveDocumentTab(tab);
    setDocPage(1);
    setDocuments([]);
  };

  const handleFaqCategoryChange = (category: FAQCategory) => {
    setActiveFaqCategory(category);
    setExpandedFaqId(null);
  };

  const handleView = async (id: string) => {
    setActionLoading(id);
    try {
      const response = await view_document(id);
      window.open(response.view_url, '_blank');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownload = async (id: string) => {
    setActionLoading(id);
    try {
      const response = await download_document(id);
      const link = document.createElement('a');
      link.href = response.download_url;
      link.download = response.filename;
      link.click();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadMore = () => {
    setDocPage(prev => prev + 1);
  };

  const toggleFaq = (id: string) => {
    setExpandedFaqId(prev => prev === id ? null : id);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase();
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const faqCategories: { key: FAQCategory; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'construct', label: 'Construct' },
    { key: 'projects', label: 'Projects' },
    { key: 'prompts', label: 'Prompts' },
    { key: 'agents', label: 'Agents' }
  ];

  const hasMoreDocuments = docPagination && docPagination.total_items > documents.length;

  return (
    <div className="content-wrapper">
      <div className="content-header-gradient" />
      <div className="help-header">
        <h1 className="help-title">Help & Support</h1>
        <p className="help-subtitle">Get assistance with your questions, report issues, and find helpful resources to keep things running smoothly.</p>
      </div>

      <div className="notice-bar">
        <svg className="notice-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 1.66667V3.33334M10 14.1667V15.8333M3.33333 10H1.66666M5.26166 5.26167L4.08333 4.08334M14.7383 5.26167L15.9167 4.08334M5.26166 14.75L4.08333 15.9167M14.7383 14.75L15.9167 15.9167M18.3333 10H16.6667M13.3333 10C13.3333 11.841 11.841 13.3333 10 13.3333C8.15905 13.3333 6.66666 11.841 6.66666 10C6.66666 8.15906 8.15905 6.66667 10 6.66667C11.841 6.66667 13.3333 8.15906 13.3333 10Z" stroke="#46AFB8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="notice-text">Best practices: Due to high resolution images in the online documents, Please do a Refresh (Ctrl + F5 in windows machine or Command + Option + R in Mac) | Use Google Chrome for better viewing experience</span>
      </div>

      <div className="document-tabs">
        <button 
          className={`document-tab ${activeDocumentTab === 'user_guide' ? 'active' : ''}`}
          onClick={() => handleTabChange('user_guide')}
        >
          User Guide
        </button>
        <button 
          className={`document-tab ${activeDocumentTab === 'product_walkthrough' ? 'active' : ''}`}
          onClick={() => handleTabChange('product_walkthrough')}
        >
          Product Walkthrough
        </button>
        <button 
          className={`document-tab ${activeDocumentTab === 'training' ? 'active' : ''}`}
          onClick={() => handleTabChange('training')}
        >
          Training
        </button>
      </div>

      {docLoading && docPage === 1 ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : docError ? (
        <div className="error-message">{docError}</div>
      ) : documents.length === 0 ? (
        <div className="empty-state">No documents found.</div>
      ) : (
        <>
          <div className="documents-grid">
            {documents.map((doc) => (
              <div key={doc.id} className="document-card">
                <div className="document-thumbnail">
                  <div className="document-thumbnail-content">
                    <img 
                      src={`${BASE}/icons/group-2147207847.svg`} 
                      alt="play" 
                      className="document-play-icon"
                      style={{ width: '48px', height: '48px' }}
                    />
                  </div>
                </div>
                <div className="document-card-content">
                  <div className="document-date">{formatDate(doc.published_date)}</div>
                  <div className="document-title">{doc.title}</div>
                  <div className="document-actions">
                    <button 
                      className="document-action" 
                      onClick={() => handleView(doc.id)}
                      disabled={actionLoading === doc.id}
                    >
                      <span>View</span>
                      <svg className="document-action-icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4.66667 11.3333L11.3333 4.66667M11.3333 4.66667H4.66667M11.3333 4.66667V11.3333" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                    <div className="document-action-divider"></div>
                    <button 
                      className="document-action" 
                      onClick={() => handleDownload(doc.id)}
                      disabled={actionLoading === doc.id}
                    >
                      <span>Download</span>
                      <svg className="document-action-icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M14 10V10.8C14 11.9201 14 12.4802 13.782 12.908C13.5903 13.2843 13.2843 13.5903 12.908 13.782C12.4802 14 11.9201 14 10.8 14H5.2C4.07989 14 3.51984 14 3.09202 13.782C2.71569 13.5903 2.40973 13.2843 2.21799 12.908C2 12.4802 2 11.9201 2 10.8V10M11.3333 6.66667L8 10M8 10L4.66667 6.66667M8 10V2" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {hasMoreDocuments && (
            <div className="load-more-container">
              <button className="load-more-btn" onClick={handleLoadMore} disabled={docLoading}>
                {docLoading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}

      <div className="faq-section">
        <div className="faq-header">
          <h2 className="faq-title">Frequently Asked Questions</h2>
          <p className="faq-subtitle">Everything you need to know about the product and other information.</p>
        </div>

        <div className="faq-container">
          <div className="faq-categories">
            {faqCategories.map((cat) => (
              <button
                key={cat.key}
                className={`faq-category ${activeFaqCategory === cat.key ? 'active' : ''}`}
                onClick={() => handleFaqCategoryChange(cat.key)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="faq-list">
            {faqLoading ? (
              <div className="loading-spinner"><div className="spinner"></div></div>
            ) : faqError ? (
              <div className="error-message">{faqError}</div>
            ) : faqs.length === 0 ? (
              <div className="empty-state">No FAQs found.</div>
            ) : (
              faqs.map((faq) => (
                <div key={faq.id} className="faq-item">
                  <button className="faq-question" onClick={() => toggleFaq(faq.id)}>
                    <span className="faq-question-text">{faq.question}</span>
                    <img 
                      src={`${BASE}/icons/container-${expandedFaqId === faq.id ? '5' : '1'}.svg`} 
                      alt="chevron" 
                      className={`faq-chevron ${expandedFaqId === faq.id ? 'expanded' : ''}`}
                      style={{ width: '12px', height: '7px' }}
                    />
                  </button>
                  {expandedFaqId === faq.id && (
                    <div className="faq-answer">
                      <p className="faq-answer-text">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="support-contact">
          <p className="support-contact-text">
            Can't find the answer you're looking for? For more details, contact <a href="mailto:reinvention@accenture.com" className="support-contact-link">reinvention@accenture.com</a>
          </p>
        </div>
      </div>

      <div className="copyright">© Copyright 2026 Accenture. All rights reserved.</div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}