import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_teams, create_team, update_team, delete_team } from '../api-client';
import type { TeamResponse, TeamCreate, TeamUpdate, TeamListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function TeamsPage() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamListParams>({ search: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamResponse | null>(null);
  const [form, setForm] = useState<TeamCreate>({ name: '', member_count: 1 });
  const [editForm, setEditForm] = useState<TeamUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamListParams, p: number) => {
    setLoading(true);
    try {
      const data = await list_teams({ ...params, page: p, page_size: 20 });
      setTeams(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_team(form);
      setShowModal(false);
      setForm({ name: '', member_count: 1 });
      setToast('Team created successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_team(editItem.id, editForm);
      setEditItem(null);
      setToast('Team updated successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team?')) return;
    try {
      await delete_team(id);
      setToast('Team deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (team: TeamResponse) => {
    setEditItem(team);
    setEditForm({
      name: team.name,
      description: team.description || '',
      member_count: team.member_count,
      lead_name: team.lead_name || '',
    });
  };

  const columns: Column<TeamResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'lead_name', header: 'Team Lead', render: (v) => v || '-' },
    { key: 'member_count', header: 'Members' },
    { key: 'modules_assigned', header: 'Modules Assigned' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Teams</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Team</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search teams..." onChange={e => handleSearch(e.target.value)} />
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<TeamResponse>
            data={teams}
            columns={columns}
            onRowClick={(row) => navigate(`/teams/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Team</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Member Count</label>
                <input className="form-input" type="number" min="1" value={form.member_count || 1} onChange={e => setForm(f => ({ ...f, member_count: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <input className="form-input" value={form.lead_name || ''} onChange={e => setForm(f => ({ ...f, lead_name: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Member Count</label>
                <input className="form-input" type="number" min="1" value={editForm.member_count || 1} onChange={e => setEditForm(f => ({ ...f, member_count: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <input className="form-input" value={editForm.lead_name || ''} onChange={e => setEditForm(f => ({ ...f, lead_name: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}