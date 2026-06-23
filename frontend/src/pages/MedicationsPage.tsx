import { useState, useEffect } from 'react';
import { list_medications, create_medication, update_medication, delete_medication } from '../api-client';
import type { MedicationResponse, MedicationCreate, MedicationUpdate, MedicationListParams } from '../types';
import { MEDICATION_FORM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MedicationListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MedicationResponse | null>(null);
  const [form, setForm] = useState<MedicationCreate>({ name: '', generic_name: '', category: '' });
  const [editForm, setEditForm] = useState<MedicationUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: MedicationListParams) => {
    setLoading(true);
    try { const data = await list_medications(p); setMedications(data.items); setTotal(data.total); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', generic_name: '', category: '' }); setShowModal(true); };
  const openEdit = (m: MedicationResponse) => { setEditItem(m); setEditForm({ name: m.name, generic_name: m.generic_name, category: m.category, form: m.form, strength: m.strength, manufacturer: m.manufacturer, contraindications: m.contraindications, side_effects: m.side_effects, interactions: m.interactions, is_active: m.is_active }); setShowModal(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) { await update_medication(editItem.id, editForm); setToast('Medication updated'); }
      else { await create_medication(form); setToast('Medication created'); }
      setShowModal(false); loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this medication?')) return;
    try { await delete_medication(id); setToast('Medication deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleToggleActive = async (m: MedicationResponse) => {
    try { await update_medication(m.id, { is_active: !m.is_active }); setToast('Status updated'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const getFormPill = (f: string) => {
    const c: Record<string, string> = { tablet: 'pill-blue', capsule: 'pill-green', liquid: 'pill-cyan', injection: 'pill-orange', topical: 'pill-purple', inhaler: 'pill-teal', patch: 'pill-pink', other: 'pill-gray' };
    return <span className={`pill ${c[f] || 'pill-gray'}`}>{f}</span>;
  };
  const columns: Column<MedicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'generic_name', header: 'Generic Name' },
    { key: 'category', header: 'Category' },
    { key: 'form', header: 'Form', render: v => v ? getFormPill(String(v)) : '-' },
    { key: 'strength', header: 'Strength', render: v => v || '-' },
    { key: 'is_active', header: 'Active', render: (v, r) => (
      <button className={`pill ${v ? 'pill-green' : 'pill-gray'}`} onClick={e => { e.stopPropagation(); handleToggleActive(r); }} style={{ cursor: 'pointer', border: 'none' }}>
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Medications</h1><button className="btn btn-primary" onClick={openCreate}>+ Add Medication</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label>Search</label><input placeholder="Name or generic..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label>Category</label><input placeholder="Category..." value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value || undefined, page: 1 })} /></div>
        </div>
        <DataTable data={medications} columns={columns} loading={loading} emptyMessage="No medications found." />
        <div className="pagination">
          <div className="pagination-info">Showing {medications.length} of {total}</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={medications.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Medication' : 'Add Medication'}</h2><button className="icon-btn" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Name</label><input value={editItem ? (editForm.name || '') : form.name} onChange={e => editItem ? setEditForm({ ...editForm, name: e.target.value }) : setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="required">Generic Name</label><input value={editItem ? (editForm.generic_name || '') : form.generic_name} onChange={e => editItem ? setEditForm({ ...editForm, generic_name: e.target.value }) : setForm({ ...form, generic_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">Category</label><input value={editItem ? (editForm.category || '') : form.category} onChange={e => editItem ? setEditForm({ ...editForm, category: e.target.value }) : setForm({ ...form, category: e.target.value })} /></div>
              <div className="form-group"><label>Form</label><select value={editItem ? (editForm.form || '') : (form.form || '')} onChange={e => editItem ? setEditForm({ ...editForm, form: e.target.value as MedicationUpdate['form'] }) : setForm({ ...form, form: e.target.value as MedicationCreate['form'] })}><option value="">Select...</option>{MEDICATION_FORM_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}</select></div>
              <div className="form-group"><label>Strength</label><input value={editItem ? (editForm.strength || '') : (form.strength || '')} onChange={e => editItem ? setEditForm({ ...editForm, strength: e.target.value }) : setForm({ ...form, strength: e.target.value })} /></div>
              <div className="form-group"><label>Manufacturer</label><input value={editItem ? (editForm.manufacturer || '') : (form.manufacturer || '')} onChange={e => editItem ? setEditForm({ ...editForm, manufacturer: e.target.value }) : setForm({ ...form, manufacturer: e.target.value })} /></div>
              <div className="form-group"><label>Contraindications</label><textarea value={editItem ? (editForm.contraindications || '') : (form.contraindications || '')} onChange={e => editItem ? setEditForm({ ...editForm, contraindications: e.target.value }) : setForm({ ...form, contraindications: e.target.value })} /></div>
              <div className="form-group"><label>Side Effects</label><textarea value={editItem ? (editForm.side_effects || '') : (form.side_effects || '')} onChange={e => editItem ? setEditForm({ ...editForm, side_effects: e.target.value }) : setForm({ ...form, side_effects: e.target.value })} /></div>
              <div className="form-group"><label>Interactions</label><textarea value={editItem ? (editForm.interactions || '') : (form.interactions || '')} onChange={e => editItem ? setEditForm({ ...editForm, interactions: e.target.value }) : setForm({ ...form, interactions: e.target.value })} /></div>
              {editItem && <div className="form-group"><label>Active</label><select value={editForm.is_active ? 'true' : 'false'} onChange={e => setEditForm({ ...editForm, is_active: e.target.value === 'true' })}><option value="true">Active</option><option value="false">Inactive</option></select></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}