import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_offers, create_offer, update_offer, approve_offer, respond_to_offer, get_applications } from '../api-client';
import type { OfferResponse, OfferRequest, OfferListParams, ApplicationResponse } from '../types';
import { OFFER_STATUS_OPTIONS, APPROVAL_DECISION_OPTIONS, CANDIDATE_RESPONSE_OPTIONS } from '../types';

export default function OffersPage() {
  const [data, setData] = useState<OfferResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<OfferListParams>({
    status: (searchParams.get('status') as any) || undefined,
    application_id: searchParams.get('application_id') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRespondModal, setShowRespondModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<OfferResponse | null>(null);
  const [createForm, setCreateForm] = useState<OfferRequest>({
    application_id: '',
    salary: 0,
    start_date: '',
    offer_expires_at: '',
  });
  const [editForm, setEditForm] = useState<OfferRequest | null>(null);
  const [approveForm, setApproveForm] = useState({
    decision: 'APPROVED' as typeof APPROVAL_DECISION_OPTIONS[number],
    comments: '',
    conditions: '',
  });
  const [respondForm, setRespondForm] = useState({
    response: 'ACCEPTED' as typeof CANDIDATE_RESPONSE_OPTIONS[number],
    comments: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadApplications();
    loadData();
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const loadApplications = async () => {
    try {
      const response = await get_applications({ screening_status: 'APPROVED' });
      setApplications(response.items);
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_offers(filters);
      setData(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newOffer = await create_offer(createForm);
      setData([...data, newOffer]);
      setShowCreateModal(false);
      setCreateForm({
        application_id: '',
        salary: 0,
        start_date: '',
        offer_expires_at: '',
      });
      setToast('Offer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer || !editForm) return;
    try {
      setSubmitting(true);
      const updatedOffer = await update_offer(selectedOffer.id, editForm);
      setData(data.map(offer => offer.id === selectedOffer.id ? updatedOffer : offer));
      setShowEditModal(false);
      setSelectedOffer(null);
      setEditForm(null);
      setToast('Offer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    try {
      setSubmitting(true);
      const approvedOffer = await approve_offer(selectedOffer.id, approveForm);
      setData(data.map(offer => offer.id === selectedOffer.id ? approvedOffer : offer));
      setShowApproveModal(false);
      setSelectedOffer(null);
      setApproveForm({
        decision: 'APPROVED',
        comments: '',
        conditions: '',
      });
      setToast('Offer approval decision recorded');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespondSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    try {
      setSubmitting(true);
      const respondedOffer = await respond_to_offer(selectedOffer.id, respondForm);
      setData(data.map(offer => offer.id === selectedOffer.id ? respondedOffer : offer));
      setShowRespondModal(false);
      setSelectedOffer(null);
      setRespondForm({
        response: 'ACCEPTED',
        comments: '',
      });
      setToast('Offer response recorded');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (offer: OfferResponse) => {
    setSelectedOffer(offer);
    setEditForm({
      application_id: offer.application_id,
      salary: offer.salary,
      bonus: offer.bonus,
      equity: offer.equity,
      benefits: offer.benefits,
      start_date: offer.start_date,
      offer_expires_at: offer.offer_expires_at,
      notes: offer.notes,
    });
    setShowEditModal(true);
  };

  const openApproveModal = (offer: OfferResponse) => {
    setSelectedOffer(offer);
    setShowApproveModal(true);
  };

  const openRespondModal = (offer: OfferResponse) => {
    setSelectedOffer(offer);
    setShowRespondModal(true);
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  const getCandidateName = (appId: string) => {
    const app = applications.find(a => a.id === appId);
    return app ? app.candidate_name : 'Unknown Candidate';
  };

  const getJobTitle = (appId: string) => {
    const app = applications.find(a => a.id === appId);
    return app ? 'Job Application' : 'Unknown Job';
  };

  const columns: Column<OfferResponse>[] = [
    {
      key: 'application_id',
      header: 'Candidate',
      render: (value) => getCandidateName(String(value))
    },
    {
      key: 'application_id',
      header: 'Job Title',
      render: (value) => getJobTitle(String(value))
    },
    {
      key: 'salary',
      header: 'Salary',
      render: (value) => formatCurrency(Number(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    {
      key: 'offer_expires_at',
      header: 'Expires',
      render: (value) => formatDateTime(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="button button-sm" onClick={() => navigate(`/offers/${row.id}`)}>
            View Details
          </button>
          <button className="icon-button" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          {row.status === 'PENDING_APPROVAL' && (
            <button className="button button-sm" onClick={() => openApproveModal(row)}>
              Approve
            </button>
          )}
          {row.status === 'EXTENDED' && !row.candidate_response && (
            <button className="button button-sm" onClick={() => openRespondModal(row)}>
              Respond
            </button>
          )}
        </div>
      )
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Offers</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>
          + Create Offer
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3 className="filters-title">Filters</h3>
          <button className="icon-button" onClick={loadData}>🔄</button>
        </div>
        <div className="filters-content">
          <div className="filters-grid">
            <div className="input-group">
              <label className="label">Status</label>
              <select 
                className="select" 
                value={filters.status || ''} 
                onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
              >
                <option value="">All Statuses</option>
                {OFFER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Application</label>
              <select 
                className="select" 
                value={filters.application_id || ''} 
                onChange={(e) => setFilters({...filters, application_id: e.target.value || undefined})}
              >
                <option value="">All Applications</option>
                {applications.map(app => (
                  <option key={app.id} value={app.id}>{app.candidate_name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div>Loading offers...</div>
          ) : error ? (
            <div className="toast toast-error">Error: {error}</div>
          ) : (
            <DataTable data={data} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Offer</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Application *</label>
                  <select 
                    className="select" 
                    required 
                    value={createForm.application_id} 
                    onChange={(e) => setCreateForm({...createForm, application_id: e.target.value})}
                  >
                    <option value="">Select Application</option>
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>{app.candidate_name} - {app.candidate_email}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Salary *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="0" 
                    required 
                    value={createForm.salary} 
                    onChange={(e) => setCreateForm({...createForm, salary: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Bonus</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="0" 
                    value={createForm.bonus || ''} 
                    onChange={(e) => setCreateForm({...createForm, bonus: Number(e.target.value) || undefined})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Equity</label>
                  <input 
                    className="input" 
                    type="text" 
                    value={createForm.equity || ''} 
                    onChange={(e) => setCreateForm({...createForm, equity: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Benefits</label>
                  <textarea 
                    className="textarea" 
                    value={createForm.benefits || ''} 
                    onChange={(e) => setCreateForm({...createForm, benefits: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Start Date *</label>
                  <input 
                    className="input" 
                    type="date" 
                    required 
                    value={createForm.start_date} 
                    onChange={(e) => setCreateForm({...createForm, start_date: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Offer Expires At *</label>
                  <input 
                    className="input" 
                    type="datetime-local" 
                    required 
                    value={createForm.offer_expires_at} 
                    onChange={(e) => setCreateForm({...createForm, offer_expires_at: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Notes</label>
                  <textarea 
                    className="textarea" 
                    value={createForm.notes || ''} 
                    onChange={(e) => setCreateForm({...createForm, notes: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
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
              <h2 className="modal-title">Edit Offer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Application *</label>
                  <select 
                    className="select" 
                    required 
                    value={editForm.application_id} 
                    onChange={(e) => setEditForm({...editForm, application_id: e.target.value})}
                  >
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>{app.candidate_name} - {app.candidate_email}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Salary *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="0" 
                    required 
                    value={editForm.salary} 
                    onChange={(e) => setEditForm({...editForm, salary: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Bonus</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="0" 
                    value={editForm.bonus || ''} 
                    onChange={(e) => setEditForm({...editForm, bonus: Number(e.target.value) || undefined})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Equity</label>
                  <input 
                    className="input" 
                    type="text" 
                    value={editForm.equity || ''} 
                    onChange={(e) => setEditForm({...editForm, equity: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Benefits</label>
                  <textarea 
                    className="textarea" 
                    value={editForm.benefits || ''} 
                    onChange={(e) => setEditForm({...editForm, benefits: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Start Date *</label>
                  <input 
                    className="input" 
                    type="date" 
                    required 
                    value={editForm.start_date} 
                    onChange={(e) => setEditForm({...editForm, start_date: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Offer Expires At *</label>
                  <input 
                    className="input" 
                    type="datetime-local" 
                    required 
                    value={editForm.offer_expires_at} 
                    onChange={(e) => setEditForm({...editForm, offer_expires_at: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Notes</label>
                  <textarea 
                    className="textarea" 
                    value={editForm.notes || ''} 
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Offer</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>✕</button>
            </div>
            <form onSubmit={handleApproveSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Decision *</label>
                  <select 
                    className="select" 
                    required 
                    value={approveForm.decision} 
                    onChange={(e) => setApproveForm({...approveForm, decision: e.target.value as any})}
                  >
                    {APPROVAL_DECISION_OPTIONS.map(decision => (
                      <option key={decision} value={decision}>{decision}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Comments *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={approveForm.comments} 
                    onChange={(e) => setApproveForm({...approveForm, comments: e.target.value})} 
                    placeholder="Add approval comments..."
                  />
                </div>
                <div className="input-group">
                  <label className="label">Conditions</label>
                  <textarea 
                    className="textarea" 
                    value={approveForm.conditions} 
                    onChange={(e) => setApproveForm({...approveForm, conditions: e.target.value})} 
                    placeholder="Any conditions for approval..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRespondModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Respond to Offer</h2>
              <button className="modal-close" onClick={() => setShowRespondModal(false)}>✕</button>
            </div>
            <form onSubmit={handleRespondSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Response *</label>
                  <select 
                    className="select" 
                    required 
                    value={respondForm.response} 
                    onChange={(e) => setRespondForm({...respondForm, response: e.target.value as any})}
                  >
                    {CANDIDATE_RESPONSE_OPTIONS.map(response => (
                      <option key={response} value={response}>{response}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Comments</label>
                  <textarea 
                    className="textarea" 
                    value={respondForm.comments} 
                    onChange={(e) => setRespondForm({...respondForm, comments: e.target.value})} 
                    placeholder="Additional comments..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowRespondModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}