import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_election, update_election, get_election_results } from '../api-client';
import type { ElectionResponse, UpdateElectionInput, ElectionResults, ElectionStatus } from '../types';

export default function ElectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<ElectionResponse | null>(null);
  const [results, setResults] = useState<ElectionResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UpdateElectionInput | null>(null);

  useEffect(() => {
    if (id) {
      loadElection();
    }
  }, [id]);

  useEffect(() => {
    if (election && election.status === 'completed') {
      loadResults();
    }
  }, [election]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadElection = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const electionData = await get_election(id);
      setElection(electionData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadResults = async () => {
    if (!id) return;
    
    try {
      setLoadingResults(true);
      const resultsData = await get_election_results(id);
      setResults(resultsData);
    } catch (err) {
      console.error('Failed to load results:', err);
    } finally {
      setLoadingResults(false);
    }
  };

  const handleEdit = () => {
    if (!election) return;
    
    setEditForm({
      title: election.title,
      description: election.description,
      start_date: election.start_date,
      end_date: election.end_date,
      candidates: election.candidates
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!election || !editForm) return;
    
    setSubmitting(true);
    try {
      const updatedElection = await update_election(election.id, editForm);
      setElection(updatedElection);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Election updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshResults = () => {
    loadResults();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const StatusPill = ({ status }: { status: ElectionStatus }) => (
    <span className={`status-pill status-${status}`}>
      {status}
    </span>
  );

  if (loading) {
    return <div className="loading">Loading election details...</div>;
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

  if (!election) {
    return (
      <div className="empty-state">
        Election not found
        <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          Back
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{election.title}</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleEdit} className="btn btn-primary">
            Edit
          </button>
          {election.status === 'completed' && (
            <button onClick={handleRefreshResults} className="btn btn-secondary">
              Refresh Results
            </button>
          )}
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <StatusPill status={election.status} />
          </div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Start Date</div>
          <div className="detail-value">{formatDateTime(election.start_date)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">End Date</div>
          <div className="detail-value">{formatDateTime(election.end_date)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Registered Voters</div>
          <div className="detail-value">{election.total_registered_voters}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{formatDateTime(election.created_at)}</div>
        </div>
        
        <div className="detail-card">
          <div className="detail-label">Updated At</div>
          <div className="detail-value">{formatDateTime(election.updated_at)}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Description</h3>
          <p>{election.description}</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Candidates</h3>
          <ol className="candidate-list">
            {election.candidates.map((candidate, index) => (
              <li key={index} className="candidate-item">
                <div className="candidate-name">{candidate.name}</div>
                <div className="candidate-party">{candidate.party}</div>
                <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  {candidate.bio}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {election.status === 'completed' && (
        <div className="card">
          <div style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Election Results</h3>
            {loadingResults ? (
              <div className="loading">Loading results...</div>
            ) : results ? (
              <>
                <div className="results-grid">
                  <div className="result-card">
                    <div className="result-value">{results.total_votes}</div>
                    <div className="result-label">Total Votes</div>
                  </div>
                  <div className="result-card">
                    <div className="result-value">{results.total_eligible}</div>
                    <div className="result-label">Eligible Voters</div>
                  </div>
                  <div className="result-card">
                    <div className="result-value">{results.turnout_percentage.toFixed(1)}%</div>
                    <div className="result-label">Turnout</div>
                  </div>
                </div>
                
                <h4 style={{ margin: '2rem 0 1rem' }}>Candidate Results</h4>
                <ol className="candidate-list">
                  {results.candidates
                    .sort((a, b) => b.vote_count - a.vote_count)
                    .map((candidate, index) => (
                    <li key={index} className="candidate-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div className="candidate-name">{candidate.candidate_name}</div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                            {candidate.vote_count} votes
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                            {candidate.percentage.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="empty-state">Results not available</div>
            )}
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Election</h3>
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
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, title: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    required
                    value={editForm.start_date}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, start_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    required
                    value={editForm.end_date}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, end_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Candidates (JSON) *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={JSON.stringify(editForm.candidates, null, 2)}
                    onChange={(e) => {
                      try {
                        const candidates = JSON.parse(e.target.value);
                        setEditForm(prev => prev ? { ...prev, candidates } : null);
                      } catch (err) {
                        // Invalid JSON, keep the text value but don't update state
                      }
                    }}
                    style={{ fontFamily: 'monospace' }}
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
                  {submitting ? 'Updating...' : 'Update Election'}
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