import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_page_object, update_page_object, list_locators, create_locator, update_locator, delete_locator } from '../api-client';
import type { PageObject, PageObjectUpdate, Locator, LocatorCreate, LocatorUpdate } from '../types';
import { PAGE_OBJECT_STATUS_OPTIONS, LOCATOR_TYPE_OPTIONS } from '../types';

export default function PageObjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PageObject | null>(null);
  const [locators, setLocators] = useState<Locator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showLocatorModal, setShowLocatorModal] = useState(false);
  const [editLocator, setEditLocator] = useState<Locator | null>(null);
  const [form, setForm] = useState<PageObjectUpdate>({});
  const [locatorForm, setLocatorForm] = useState<LocatorCreate>({
    page_object_id: '',
    name: '',
    locator_type: 'css',
    locator_value: ''
  });

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [pageObj, locatorRes] = await Promise.all([
        get_page_object(id),
        list_locators({ page_object_id: id })
      ]);
      setItem(pageObj);
      setLocators(locatorRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      page_url_pattern: item.page_url_pattern,
      description: item.description,
      status: item.status
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!id) return;
    try {
      await update_page_object(id, form);
      setToast('Page object updated');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleAddLocator = () => {
    setEditLocator(null);
    setLocatorForm({
      page_object_id: id || '',
      name: '',
      locator_type: 'css',
      locator_value: ''
    });
    setShowLocatorModal(true);
  };

  const handleEditLocator = (loc: Locator) => {
    setEditLocator(loc);
    setLocatorForm({
      page_object_id: loc.page_object_id,
      name: loc.name,
      locator_type: loc.locator_type,
      locator_value: loc.locator_value,
      notes: loc.notes
    });
    setShowLocatorModal(true);
  };

  const handleSaveLocator = async () => {
    try {
      if (editLocator) {
        const updateData: LocatorUpdate = {
          name: locatorForm.name,
          locator_type: locatorForm.locator_type,
          locator_value: locatorForm.locator_value,
          notes: locatorForm.notes
        };
        await update_locator(editLocator.id, updateData);
        setToast('Locator updated');
      } else {
        await create_locator(locatorForm);
        setToast('Locator created');
      }
      setShowLocatorModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteLocator = async (locId: string) => {
    if (!window.confirm('Delete this locator?')) return;
    try {
      await delete_locator(locId);
      setToast('Locator deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="empty">Page object not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button onClick={() => navigate(-1)} className="btn-secondary">← Back</button>
        <h1>{item.name}</h1>
        <button onClick={handleEdit} className="btn-primary">Edit</button>
      </div>
      <div className="detail-content">
        <div className="detail-section">
          <h2>Details</h2>
          <div className="detail-grid">
            <div className="detail-item"><span className="label">ID:</span><span>{item.id}</span></div>
            <div className="detail-item"><span className="label">URL Pattern:</span><span>{item.page_url_pattern || '-'}</span></div>
            <div className="detail-item"><span className="label">Status:</span><span className={`badge badge-${item.status}`}>{item.status}</span></div>
            <div className="detail-item"><span className="label">Description:</span><span>{item.description || '-'}</span></div>
            <div className="detail-item"><span className="label">Created:</span><span>{new Date(item.created_at).toLocaleString()}</span></div>
            <div className="detail-item"><span className="label">Updated:</span><span>{new Date(item.updated_at).toLocaleString()}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="section-header">
            <h2>Locators ({locators.length})</h2>
            <button onClick={handleAddLocator} className="btn-primary">+ Add Locator</button>
          </div>
          {locators.length === 0 ? (
            <div className="empty">No locators found</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Element Name</th>
                  <th>Type</th>
                  <th>Stability</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {locators.map(loc => (
                  <tr key={loc.id}>
                    <td>{loc.name}</td>
                    <td>{loc.locator_type}</td>
                    <td><span className={`badge badge-${loc.stability_status}`}>{loc.stability_status}</span></td>
                    <td>{loc.notes || '-'}</td>
                    <td>
                      <button onClick={() => handleEditLocator(loc)} className="btn-sm">Edit</button>
                      <button onClick={() => handleDeleteLocator(loc.id)} className="btn-sm btn-danger">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Page Object</h2>
            <div className="form-group">
              <label>Page Name *</label>
              <input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>URL Pattern</label>
              <input value={form.page_url_pattern || ''} onChange={e => setForm({...form, page_url_pattern: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status || ''} onChange={e => setForm({...form, status: e.target.value as PageObjectUpdate['status']})}>
                {PAGE_OBJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} className="btn-primary">Save</button>
            </div>
          </div>
        </div>
      )}
      {showLocatorModal && (
        <div className="modal-overlay" onClick={() => setShowLocatorModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editLocator ? 'Edit Locator' : 'Add Locator'}</h2>
            <div className="form-group">
              <label>Element Name *</label>
              <input value={locatorForm.name} onChange={e => setLocatorForm({...locatorForm, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Locator Type</label>
              <select value={locatorForm.locator_type} onChange={e => setLocatorForm({...locatorForm, locator_type: e.target.value as LocatorCreate['locator_type']})}>
                {LOCATOR_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Locator Value *</label>
              <input value={locatorForm.locator_value} onChange={e => setLocatorForm({...locatorForm, locator_value: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={locatorForm.notes || ''} onChange={e => setLocatorForm({...locatorForm, notes: e.target.value})} />
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowLocatorModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSaveLocator} className="btn-primary">{editLocator ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}