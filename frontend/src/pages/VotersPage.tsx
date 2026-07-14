import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_voters, create_voter, update_voter, verify_voter } from '../api-client';
import type { VoterResponse, VoterListParams, CreateVoterInput, UpdateVoterInput, VoterStatus } from '../types';
import { VOTER_STATUS_OPTIONS } from '../types';

export default function VotersPage() {
  const navigate = useNavigate();
  const [voters, setVoters] = useState<VoterResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<VoterListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingVoter, setEditingVoter] = useState<VoterResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<CreateVoterInput>({
    geid: '',
    pin: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: ''
  });
  const [editForm, setEditForm] = useState<UpdateVoterInput | null>(null);

  const loadVoters = async (params: VoterListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_voters(params);
      setVoters(response.voters);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVoters(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newVoter = await create_voter(createForm);
      setVoters(prev => [newVoter, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        geid: '',
        pin: '',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: ''
      });
      setToast('Voter registered successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVoter || !editForm) return;
    
    setSubmitting(true);
    try {
      const updatedVoter = await update_voter(editingVoter.id, editForm);
      setVoters(prev => prev.map(v => v.id === updatedVoter.id ? updatedVoter : v));
      setShowEditModal(false);
      setEditingVoter(null);
      setEditForm(null);
      setToast('Voter updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (voter: VoterResponse) => {
    setEditingVoter(voter);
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

  const handleVerify = async (id: string) => {
    if (!window.confirm('Are you sure you want to verify this voter?')) return;
    
    setVerifying(id);
    try {
      const updatedVoter = await verify_voter(id);
      setVoters(prev => prev.map(v => v.id === updatedVoter.id ? updatedVoter : v));
      setToast('Voter verified successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setVerifying(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const StatusPill = ({ status }: { status: VoterStatus }) => (
    <span className={`status-pill status-${status}`}>
      {status}
    </span>
  );

  const columns: Column<VoterResponse>[] = [
    { key: 'geid', header: 'GEID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <StatusPill status={value as VoterStatus} />
    },
    { 
      key: 'registration_date', 
      header: 'Registration Date',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'verification_date',
      header: 'Verification Date',
      render: (value) => value ? formatDate(value as string) : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => handleEdit(row)}
            className="btn btn-icon"
            title="Edit"
          >
            ✏️
          </button>
          {row.status === 'pending' && (
            <button
              onClick={() => handleVerify(row.id)}
              className="btn btn-secondary"
              disabled={verifying === row.id}
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              {verifying === row.id ? 'Verifying...' : 'Verify'}
            </button>
          )}
          <button
            onClick={() => navigate(`/voters/${row.id}`)}
            className="btn btn-primary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Voters</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          + Register Voter
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search voters..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as VoterStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {VOTER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => loadVoters(filters)}
          className="btn btn-icon"
          title="Refresh"
          style={{ marginTop: '1.25rem' }}
        >
          🔄
        </button>
      </div>

      <DataTable
        data={voters}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No voters registered yet"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register New Voter</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">GEID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.geid}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, geid: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">PIN *</label>
                  <input
                    type="password"
                    className="form-input"
                    required
                    value={createForm.pin}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, pin: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.address}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Registering...' : 'Register Voter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && editingVoter && (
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