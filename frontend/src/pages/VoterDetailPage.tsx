import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_voter, update_voter } from '../api-client';
import type { VoterResponse, UpdateVoterInput, VoterStatus } from '../types';

export default function VoterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [voter, setVoter] = useState<VoterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UpdateVoterInput | null>(null);

  useEffect(() => {
    if (id) {
      loadVoter();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadVoter = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const voterData = await get_voter(id);
      setVoter(voterData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!voter) return;
    
    setEditForm({
      geid: voter.geid,
      pin: '',
      first_name: voter.first_name,
      last_name: voter.last_name,
      email: voter.email,
      phone: voter.phone,
      date_of_birth: voter.date_of_birth,
      address: voter.address
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voter || !editForm) return;
    
    setSubmitting(true);
    try {
      const updatedVoter = await update_voter(voter.id, editForm);
      setVoter(updatedVoter);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Voter updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const StatusPill = ({ status }: { status: VoterStatus }) => (
    <span className={`status-pill status-${status}`}>
      {status}
    </span>
  );

  if (loading) {
    return <div className="loading">Loading voter details...</div>;
  }

  if (error) {
    return (
      <div className="error">
        {error}
        <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginLeft: '1rem' }}>
          Back
        </button>
      </div>
    );
  }

  if (!voter) {
    return (
      <div className="empty-state">
        Voter not found
        <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          Back
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{voter.first_name} {voter.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleEdit} className="btn btn-primary">
            Edit
          </button>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-label">GEID</div>
          <div className="detail-value">{voter.geid}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <StatusPill status={voter.status} />
          </div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">First Name</div>
          <div className="detail-value">{voter.first_name}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Last Name</div>
          <div className="detail-value">{voter.last_name}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Email</div>
          <div className="detail-value">{voter.email}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Phone</div>
          <div className="detail-value">{voter.phone}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Date of Birth</div>
          <div className="detail-value">{formatDate(voter.date_of_birth)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Registration Date</div>
          <div className="detail-value">{formatDateTime(voter.registration_date)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Verification Date</div>
          <div className="detail-value">
            {voter.verification_date ? formatDateTime(voter.verification_date) : 'Not verified'}
          </div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{formatDateTime(voter.created_at)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Updated At</div>
          <div className="detail-value">{formatDateTime(voter.updated_at)}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Address</h3>
          <p>{voter.address}</p>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Voter</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">GEID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.geid}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, geid: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">PIN *</label>
                  <input
                    type="password"
                    className="form-input"
                    required
                    value={editForm.pin}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, pin: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={editForm.address}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Voter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}