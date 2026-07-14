import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_elections, create_election, update_election } from '../api-client';
import type { ElectionResponse, ElectionListParams, CreateElectionInput, UpdateElectionInput, ElectionStatus } from '../types';
import { ELECTION_STATUS_OPTIONS } from '../types';

export default function ElectionsPage() {
  const navigate = useNavigate();
  const [elections, setElections] = useState<ElectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ElectionListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingElection, setEditingElection] = useState<ElectionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<CreateElectionInput>({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    candidates: []
  });
  const [editForm, setEditForm] = useState<UpdateElectionInput | null>(null);

  const loadElections = async (params: ElectionListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_elections(params);
      setElections(response.elections);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadElections(filters);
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
      const newElection = await create_election(createForm);
      setElections(prev => [newElection, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        start_date: '',
        end_date: '',
        candidates: []
      });
      setToast('Election created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingElection || !editForm) return;
    
    setSubmitting(true);
    try {
      const updatedElection = await update_election(editingElection.id, editForm);
      setElections(prev => prev.map(e => e.id === updatedElection.id ? updatedElection : e));
      setShowEditModal(false);
      setEditingElection(null);
      setEditForm(null);
      setToast('Election updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (election: ElectionResponse) => {
    setEditingElection(election);
    setEditForm({
      title: election.title,
      description: election.description,
      start_date: election.start_date,
      end_date: election.end_date,
      candidates: election.candidates
    });
    setShowEditModal(true);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const StatusPill = ({ status }: { status: ElectionStatus }) => (
    <span className={`status-pill status-${status}`}>
      {status}
    </span>
  );

  const columns: Column<ElectionResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <StatusPill status={value as ElectionStatus} />
    },
    { 
      key: 'start_date', 
      header: 'Start Date',
      render: (value) => formatDateTime(value as string)
    },
    { 
      key: 'end_date', 
      header: 'End Date',
      render: (value) => formatDateTime(value as string)
    },
    { key: 'total_registered_voters', header: 'Registered Voters' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDateTime(value as string)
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
          {row.status === 'completed' && (
            <button
              onClick={() => navigate(`/elections/${row.id}`)}
              className="btn btn-secondary"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              View Results
            </button>
          )}
          <button
            onClick={() => navigate(`/elections/${row.id}`)}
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
        <h1 className="page-title">Elections</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          + Create Election
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ElectionStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {ELECTION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => loadElections(filters)}
          className="btn btn-icon"
          title="Refresh"
          style={{ marginTop: '1.25rem' }}
        >
          🔄
        </button>
      </div>

      <DataTable
        data={elections}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No elections created"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Election</h3>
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
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    required
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    required
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Candidates (JSON) *</label>
                  <textarea
                    className="form-textarea"
                    required
                    placeholder='[{"name": "John Doe", "party": "Democratic", "bio": "..."}, {"name": "Jane Smith", "party": "Republican", "bio": "..."}]'
                    value={JSON.stringify(createForm.candidates, null, 2)}
                    onChange={(e) => {
                      try {
                        const candidates = JSON.parse(e.target.value);
                        setCreateForm(prev => ({ ...prev, candidates }));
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
                  {submitting ? 'Creating...' : 'Create Election'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && editingElection && (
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