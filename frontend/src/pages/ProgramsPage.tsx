import { useState, useEffect } from 'react';
import { list_programs, create_program, update_program, delete_program } from '../api-client';
import type { ProgramResponse, ProgramCreateRequest, ProgramUpdateRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramResponse | null>(null);
  const [form, setForm] = useState<ProgramCreateRequest>({ name: '', code: '', department: '', is_active: true });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, [search, activeFilter]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_programs({
        search: search || undefined,
        is_active: activeFilter === '' ? undefined : activeFilter === 'true'
      });
      setPrograms(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = () => {
    setEditingProgram(null);
    setForm({ name: '', code: '', department: '', is_active: true });
    setShowModal(true);
  };
  const handleEdit = (program: ProgramResponse) => {
    setEditingProgram(program);
    setForm({ name: program.name, code: program.code, description: program.description, department: program.department, is_active: program.is_active });
    setShowModal(true);
  };
  const handleDelete = async (program: ProgramResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${program.name}"?`)) return;
    try {
      await delete_program(program.id);
      setToast('Program deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };
  const handleToggleActive = async (program: ProgramResponse) => {
    try {
      await update_program(program.id, { is_active: !program.is_active });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.code || !form.department) {
      setToast('Please fill in all required fields');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setSaving(true);
    try {
      if (editingProgram) {
        const updateData: ProgramUpdateRequest = { name: form.name, description: form.description, department: form.department, is_active: form.is_active };
        await update_program(editingProgram.id, updateData);
        setToast('Program updated');
      } else {
        await create_program(form);
        setToast('Program created');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'is_active', header: 'Status', render: (val) => (
      <span className={`pill ${val ? 'pill-green' : 'pill-gray'}`}>{val ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'created_at', header: 'Created', render: (val) => new Date(String(val)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }} title={row.is_active ? 'Deactivate' : 'Activate'}>
          {row.is_active ? '⏸️' : '▶️'}
        </button>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Programs</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Program</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search programs..." />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={activeFilter} onChange={e => setActiveFilter(e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>}
      <DataTable<ProgramResponse> data={programs} columns={columns} loading={loading} emptyMessage="No programs found" />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProgram ? 'Edit Program' : 'Create Program'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Code *</label>
                  <input type="text" className="form-input" value={form.code} onChange={e => setForm(prev => ({ ...prev, code: e.target.value }))} disabled={!!editingProgram} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input type="text" className="form-input" value={form.department} onChange={e => setForm(prev => ({ ...prev, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" rows={3} value={form.description || ''} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}