import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_candidates, create_candidate, update_candidate, delete_candidate } from '../api-client';
import type { CandidateResponse, CandidateRequest, CandidateListParams } from '../types';
import { CANDIDATE_STATUS_OPTIONS, CANDIDATE_TIER_OPTIONS } from '../types';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<CandidateResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CandidateListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<CandidateResponse | null>(null);
  const [form, setForm] = useState<CandidateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    tier: 'entry',
    status: 'new',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCandidates();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCandidates = async () => {
    try {
      setLoading(true);
      const response = await get_candidates(filters);
      setCandidates(response.candidates);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCandidate = async () => {
    try {
      const newCandidate = await create_candidate(form);
      setCandidates(prev => [newCandidate, ...prev]);
      setShowModal(false);
      resetForm();
      setToast('Candidate created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditCandidate = async () => {
    if (!editingCandidate) return;
    try {
      const updated = await update_candidate(editingCandidate.id, form);
      setCandidates(prev => prev.map(c => c.id === updated.id ? updated : c));
      setShowModal(false);
      setEditingCandidate(null);
      resetForm();
      setToast('Candidate updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDeleteCandidate = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this candidate?')) return;
    try {
      await delete_candidate(id);
      setCandidates(prev => prev.filter(c => c.id !== id));
      setToast('Candidate deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      tier: 'entry',
      status: 'new',
    });
  };

  const openEditModal = (candidate: CandidateResponse) => {
    setEditingCandidate(candidate);
    setForm({
      first_name: candidate.first_name,
      last_name: candidate.last_name,
      email: candidate.email,
      phone: candidate.phone || '',
      tier: candidate.tier,
      status: candidate.status || 'new',
      position_id: candidate.position_id,
      resume_url: candidate.resume_url,
      github_profile: candidate.github_profile,
      linkedin_profile: candidate.linkedin_profile,
      screening_score: candidate.screening_score,
      portfolio_score: candidate.portfolio_score,
      notes: candidate.notes,
    });
    setShowModal(true);
  };

  const columns: Column<CandidateResponse>[] = [
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`,
    },
    { key: 'email', header: 'Email' },
    {
      key: 'tier',
      header: 'Tier',
      render: (value) => <span className={`tier-badge tier-${value}`}>{value}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>,
    },
    { key: 'screening_score', header: 'Screening Score' },
    { key: 'portfolio_score', header: 'Portfolio Score' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDeleteCandidate(row.id)} className="btn btn-sm btn-danger">
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Candidates</h1>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="btn btn-primary">
          + Add Candidate
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            placeholder="Search candidates..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All Statuses</option>
            {CANDIDATE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Tier</label>
          <select
            className="form-select"
            value={filters.tier || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value as any }))}
          >
            <option value="">All Tiers</option>
            {CANDIDATE_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={candidates}
        columns={columns}
        loading={loading}
        emptyMessage="No candidates found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCandidate ? 'Edit Candidate' : 'Add Candidate'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-grid">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tier *</label>
                    <select
                      className="form-select"
                      value={form.tier}
                      onChange={(e) => setForm(prev => ({ ...prev, tier: e.target.value as any }))}
                      required
                    >
                      {CANDIDATE_TIER_OPTIONS.map(tier => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status || 'new'}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {CANDIDATE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Resume URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.resume_url || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, resume_url: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GitHub Profile</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.github_profile || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, github_profile: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">LinkedIn Profile</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.linkedin_profile || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, linkedin_profile: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button
                onClick={editingCandidate ? handleEditCandidate : handleCreateCandidate}
                className="btn btn-primary"
              >
                {editingCandidate ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}