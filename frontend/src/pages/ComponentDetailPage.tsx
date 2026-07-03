import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_migration_notes, create_migration_note, delete_migration_note, list_developers } from '../api-client';
import type { Component, ComponentUpdate, MigrationNote, MigrationNoteCreate, Developer, Status, ComponentType, Priority, NoteType } from '../types';
import { STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, PRIORITY_OPTIONS, NOTE_TYPE_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [notes, setNotes] = useState<MigrationNote[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [noteForm, setNoteForm] = useState<MigrationNoteCreate>({
    component_id: id || '',
    note_type: 'info',
    content: '',
  });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [comp, notesData, devsData] = await Promise.all([
          get_component(id),
          list_migration_notes({ component_id: id, page_size: 100 }),
          list_developers({ page_size: 100 }),
        ]);
        setComponent(comp);
        setNotes(notesData.items);
        setDevelopers(devsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!component) return;
    setEditForm({
      name: component.name,
      angular_path: component.angular_path,
      react_path: component.react_path,
      component_type: component.component_type,
      status: component.status,
      priority: component.priority,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      assigned_to: component.assigned_to,
      description: component.description,
      dependencies: component.dependencies,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEditModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleNoteSubmit = async () => {
    try {
      const note = await create_migration_note(noteForm);
      setNotes((prev) => [note, ...prev]);
      setShowNoteModal(false);
      setNoteForm({ component_id: id || '', note_type: 'info', content: '' });
      setToast('Note added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await delete_migration_note(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setToast('Note deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!component) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div>
      <a href="#" className="back-link" onClick={(e) => { e.preventDefault(); navigate(-1); }}>← Back</a>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Component</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill pill-${component.priority}`}>{component.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Type</div>
            <div className="detail-value"><span className={`pill pill-${component.component_type}`}>{component.component_type}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{component.assigned_developer_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{component.angular_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{component.react_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{component.estimated_hours}h</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{component.actual_hours !== null ? `${component.actual_hours}h` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Dependencies</div>
            <div className="detail-value">{component.dependencies || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(component.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Description</div>
            <div className="detail-value">{component.description || '-'}</div>
          </div>
        </div>
      </div>
      <div className="notes-section">
        <div className="notes-header">
          <h2>Migration Notes</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNoteModal(true)}>+ Add Note</button>
        </div>
        {notes.length === 0 ? (
          <div className="empty-state"><p>No notes yet.</p></div>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="note-card">
              <div className="note-header">
                <div className="note-meta">
                  <span className={`pill pill-${note.note_type}`}>{note.note_type}</span>
                  <span className="note-date">{new Date(note.created_at).toLocaleString()}</span>
                </div>
                <button className="icon-btn danger" onClick={() => handleDeleteNote(note.id)} title="Delete">🗑</button>
              </div>
              <div className="note-content">{note.content}</div>
            </div>
          ))
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.angular_path || ''}
                  onChange={(e) => setEditForm({ ...editForm, angular_path: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.react_path || ''}
                  onChange={(e) => setEditForm({ ...editForm, react_path: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select
                  className="form-select"
                  value={editForm.component_type || ''}
                  onChange={(e) => setEditForm({ ...editForm, component_type: e.target.value as ComponentType })}
                >
                  {COMPONENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  value={editForm.estimated_hours || 0}
                  onChange={(e) => setEditForm({ ...editForm, estimated_hours: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  value={editForm.actual_hours ?? ''}
                  onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={editForm.assigned_to || ''}
                  onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {developers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.dependencies || ''}
                  onChange={(e) => setEditForm({ ...editForm, dependencies: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showNoteModal && (
        <div className="modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Migration Note</h2>
              <button className="icon-btn" onClick={() => setShowNoteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Note Type</label>
                <select
                  className="form-select"
                  value={noteForm.note_type}
                  onChange={(e) => setNoteForm({ ...noteForm, note_type: e.target.value as NoteType })}
                >
                  {NOTE_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Content</label>
                <textarea
                  className="form-textarea"
                  rows={5}
                  value={noteForm.content}
                  onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowNoteModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleNoteSubmit}>Add Note</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}