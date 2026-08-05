import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_supervisor_reviews, submit_supervisor_review, list_agents } from '../api-client';
import { REVIEW_STATUS_OPTIONS, DECISION_OPTIONS } from '../types';
import type { TicketResponse, SupervisorReviewCreate, SupervisorReviewListParams, AgentResponse, ReviewStatus, Decision } from '../types';
export default function SupervisorReviewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<SupervisorReviewListParams>({
    review_status: (searchParams.get('review_status') as ReviewStatus) || 'PENDING',
    priority_label: undefined
  });
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewingTicket, setReviewingTicket] = useState<TicketResponse | null>(null);
  const [reviewForm, setReviewForm] = useState<SupervisorReviewCreate>({
    decision: 'APPROVE',
    reviewer_id: '',
    notes: '',
    assign_to_agent_id: ''
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadAgents = async () => {
      try {
        const res = await list_agents({ role: 'supervisor', page_size: 100 });
        setAgents(res.items);
        if (res.items.length > 0) {
          setReviewForm(f => ({ ...f, reviewer_id: res.items[0].id }));
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadAgents();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_supervisor_reviews({ ...filters, page, page_size: 20 });
        setTickets(res.items);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openReviewModal = (ticket: TicketResponse) => {
    setReviewingTicket(ticket);
    setReviewForm({
      decision: 'APPROVE',
      reviewer_id: agents[0]?.id || '',
      notes: '',
      assign_to_agent_id: ''
    });
    setShowReviewModal(true);
  };
  const handleReview = async () => {
    if (!reviewingTicket) return;
    setSubmitting(true);
    try {
      await submit_supervisor_review(reviewingTicket.id, reviewForm);
      setTickets(prev => prev.filter(t => t.id !== reviewingTicket.id));
      setShowReviewModal(false);
      showToast('Review submitted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.title}</span> },
    { key: 'priority_label', header: 'Priority', render: (_, row) => <span className={`badge ${row.priority_label === 'P1-A' ? 'badge-red' : row.priority_label === 'P1-B' ? 'badge-orange' : 'badge-yellow'}`}>{row.priority_label}</span> },
    { key: 'category', header: 'Category' },
    { key: 'reporter_name', header: 'Reporter' },
    { key: 'waiting_time_minutes', header: 'Waiting', render: (_, row) => <span className={row.is_sla_breached ? 'sla-breach' : ''}>{row.waiting_time_minutes}m{row.is_sla_breached && ' ⚠️'}</span> },
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Supervisor Review</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Review Status</label>
          <select value={filters.review_status || ''} onChange={e => { setFilters(f => ({ ...f, review_status: e.target.value as ReviewStatus || undefined })); setPage(1); }}>
            <option value="">All</option>
            {REVIEW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select value={filters.priority_label || ''} onChange={e => { setFilters(f => ({ ...f, priority_label: e.target.value as 'P1-A' | 'P1-B' | 'P2-A' || undefined })); setPage(1); }}>
            <option value="">All</option>
            <option value="P1-A">P1-A</option>
            <option value="P1-B">P1-B</option>
            <option value="P2-A">P2-A</option>
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading reviews...</div> : (
          <DataTable data={tickets} columns={columns} keyField="id"
            actions={row => (
              <>
                <button className="btn btn-sm btn-primary" onClick={() => openReviewModal(row)}>Review</button>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/tickets/${row.id}`)}>View Details</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showReviewModal && reviewingTicket && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Ticket: {reviewingTicket.ticket_number}</h2>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius)' }}>
              <strong>{reviewingTicket.title}</strong>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{reviewingTicket.description.substring(0, 200)}...</p>
            </div>
            <div className="form-group">
              <label>Decision *</label>
              <select value={reviewForm.decision} onChange={e => setReviewForm(f => ({ ...f, decision: e.target.value as Decision }))}>
                {DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Reviewer *</label>
              <select value={reviewForm.reviewer_id} onChange={e => setReviewForm(f => ({ ...f, reviewer_id: e.target.value }))}>
                {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            {reviewForm.decision === 'APPROVE' && (
              <div className="form-group">
                <label>Assign to Agent</label>
                <select value={reviewForm.assign_to_agent_id || ''} onChange={e => setReviewForm(f => ({ ...f, assign_to_agent_id: e.target.value }))}>
                  <option value="">Select agent...</option>
                  {agents.filter(a => a.role === 'agent' || a.role === 'supervisor').map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>Notes</label>
              <textarea value={reviewForm.notes || ''} onChange={e => setReviewForm(f => ({ ...f, notes: e.target.value }))} placeholder="Add review notes..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleReview} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Review'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}