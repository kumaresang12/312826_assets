import { useState, useEffect } from 'react';
import { get_clinical_notes, get_patients, create_clinical_note, update_clinical_note, delete_clinical_note } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { NOTE_TYPE_OPTIONS } from '../types';
import type { ClinicalNoteResponse, ClinicalNoteListParams, ClinicalNoteCreate, ClinicalNoteUpdate, PatientResponse, NoteType } from '../types';
export default function ClinicalNotesPage() {
  const [notes, setNotes] = useState<ClinicalNoteResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClinicalNoteListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingNote, setEditingNote] = useState<ClinicalNoteResponse | null>(null);
  const [form, setForm] = useState<ClinicalNoteCreate>({ patient_id: '', note_type: 'progress', content: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadPatients = async () => { try { const res = await get_patients({ page_size: 100 }); setPatients(res.items); } catch (e) { setError((e as Error).message); } };
    loadPatients();
  }, []);
  useEffect(() => { loadNotes(); }, [filters, page]);
  const loadNotes = async () => {
    setLoading(true);
    try { const res = await get_clinical_notes({ ...filters, page, page_size: 20 }); setNotes(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => { setEditingNote(null); setForm({ patient_id: '', note_type: 'progress', content: '' }); setShowModal(true); };
  const handleEdit = (note: ClinicalNoteResponse) => {
    setEditingNote(note);
    setForm({ patient_id: note.patient_id, note_type: note.note_type, content: note.content, is_signed: note.is_signed });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this note?')) return;
    try { await delete_clinical_note(id); setToast('Note deleted'); loadNotes(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingNote) { await update_clinical_note(editingNote.id, { note_type: form.note_type, content: form.content, is_signed: form.is_signed } as ClinicalNoteUpdate); setToast('Note updated'); }
      else { await create_clinical_note(form); setToast('Note created'); }
      setShowModal(false); loadNotes();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const columns: Column<ClinicalNoteResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'note_type', header: 'Type', render: v => <span className="pill pill-blue">{v}</span> },
    { key: 'content', header: 'Content', render: v => String(v).substring(0, 100) + (String(v).length > 100 ? '...' : '') },
    { key: 'author_name', header: 'Author' },
    { key: 'is_signed', header: 'Signed', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Yes' : 'No'}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Clinical Notes</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Note</button></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.note_type || ''} onChange={e => { setFilters(f => ({ ...f, note_type: e.target.value as NoteType || undefined })); setPage(1); }}>
          <option value="">All Types</option>{NOTE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => { setFilters(f => ({ ...f, patient_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Patients</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={notes} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {notes.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingNote ? 'Edit Note' : 'Add Note'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              {!editingNote && <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}><option value="">Select...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label required">Note Type</label><select className="form-select" value={form.note_type} onChange={e => setForm(f => ({ ...f, note_type: e.target.value as NoteType }))}>{NOTE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Content</label><textarea className="form-textarea" style={{ minHeight: '200px' }} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_signed || false} onChange={e => setForm(f => ({ ...f, is_signed: e.target.checked }))} /><span>Sign Note</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}