import { useState, useEffect } from 'react';
import { list_equipment_requests, list_workers, create_equipment_request, update_equipment_request, delete_equipment_request } from '../api-client';
import type { EquipmentRequest, EquipmentRequestCreate, EquipmentRequestUpdate, EquipmentRequestListParams, Worker } from '../types';
import { EQUIPMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'Pending': return 'pill-gray';
    case 'Ordered': return 'pill-blue';
    case 'Shipped': return 'pill-purple';
    case 'Delivered': return 'pill-green';
    case 'Cancelled': return 'pill-red';
    default: return 'pill-gray';
  }
}
export default function EquipmentRequestsPage() {
  const [equipment, setEquipment] = useState<EquipmentRequest[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EquipmentRequestListParams>({
    worker_id: undefined,
    status: undefined,
    search: '',
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editEquip, setEditEquip] = useState<EquipmentRequest | null>(null);
  const [form, setForm] = useState<EquipmentRequestCreate>({ worker_id: '', item_name: '', requested_date: '' });
  const [editForm, setEditForm] = useState<EquipmentRequestUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [equipRes, workersRes] = await Promise.all([
        list_equipment_requests(filters),
        list_workers({ page_size: 100 })
      ]);
      setEquipment(equipRes.items);
      setTotal(equipRes.total);
      setPage(equipRes.page);
      setTotalPages(equipRes.total_pages);
      setWorkers(workersRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditEquip(null);
    setForm({ worker_id: '', item_name: '', requested_date: '', item_description: '', notes: '' });
    setModalOpen(true);
  };
  const openEditModal = (eq: EquipmentRequest) => {
    setEditEquip(eq);
    setEditForm({
      item_name: eq.item_name,
      item_description: eq.item_description,
      status: eq.status,
      ordered_date: eq.ordered_date,
      shipped_date: eq.shipped_date,
      delivered_date: eq.delivered_date,
      tracking_number: eq.tracking_number,
      notes: eq.notes
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editEquip) {
        await update_equipment_request(editEquip.id, editForm);
        setToast('Request updated');
      } else {
        await create_equipment_request(form);
        setToast('Request created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (eq: EquipmentRequest) => {
    if (!window.confirm(`Delete ${eq.item_name}?`)) return;
    try {
      await delete_equipment_request(eq.id);
      setToast('Request deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (eq: EquipmentRequest, newStatus: string) => {
    try {
      await update_equipment_request(eq.id, { status: newStatus as EquipmentRequest['status'] });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<EquipmentRequest>[] = [
    { key: 'worker_name', header: 'Worker' },
    { key: 'item_name', header: 'Item' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {EQUIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'requested_date', header: 'Requested' },
    { key: 'ordered_date', header: 'Ordered', render: v => String(v || '-') },
    { key: 'delivered_date', header: 'Delivered', render: v => String(v || '-') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Equipment Requests</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Request</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="form-input" placeholder="Search by item name..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="form-select" value={filters.worker_id || ''} onChange={e => setFilters(f => ({ ...f, worker_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Workers</option>
          {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as EquipmentRequestListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {EQUIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading equipment requests...</div> : (
          <>
            <DataTable<EquipmentRequest> data={equipment} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {equipment.length} of {total} requests</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editEquip ? 'Edit Request' : 'Add Request'}</h2><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              {!editEquip && (
                <div className="form-group"><label className="form-label required">Worker</label>
                  <select className="form-select-full" value={form.worker_id} onChange={e => setForm(f => ({ ...f, worker_id: e.target.value }))}>
                    <option value="">Select worker...</option>
                    {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label required">Item Name</label>
                <input className="form-input-full" value={editEquip ? editForm.item_name || '' : form.item_name} onChange={e => editEquip ? setEditForm(f => ({ ...f, item_name: e.target.value })) : setForm(f => ({ ...f, item_name: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label">Description</label>
                <textarea className="form-textarea" value={editEquip ? editForm.item_description || '' : form.item_description || ''} onChange={e => editEquip ? setEditForm(f => ({ ...f, item_description: e.target.value })) : setForm(f => ({ ...f, item_description: e.target.value }))} />
              </div>
              {!editEquip && (
                <div className="form-group"><label className="form-label required">Requested Date</label>
                  <input type="date" className="form-input-full" value={form.requested_date} onChange={e => setForm(f => ({ ...f, requested_date: e.target.value }))} />
                </div>
              )}
              {editEquip && (
                <>
                  <div className="form-group"><label className="form-label">Status</label>
                    <select className="form-select-full" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as EquipmentRequestUpdate['status'] }))}>
                      {EQUIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Ordered Date</label>
                    <input type="date" className="form-input-full" value={editForm.ordered_date || ''} onChange={e => setEditForm(f => ({ ...f, ordered_date: e.target.value || null }))} />
                  </div>
                  <div className="form-group"><label className="form-label">Shipped Date</label>
                    <input type="date" className="form-input-full" value={editForm.shipped_date || ''} onChange={e => setEditForm(f => ({ ...f, shipped_date: e.target.value || null }))} />
                  </div>
                  <div className="form-group"><label className="form-label">Delivered Date</label>
                    <input type="date" className="form-input-full" value={editForm.delivered_date || ''} onChange={e => setEditForm(f => ({ ...f, delivered_date: e.target.value || null }))} />
                  </div>
                  <div className="form-group"><label className="form-label">Tracking Number</label>
                    <input className="form-input-full" value={editForm.tracking_number || ''} onChange={e => setEditForm(f => ({ ...f, tracking_number: e.target.value || null }))} />
                  </div>
                </>
              )}
              <div className="form-group"><label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editEquip ? editForm.notes || '' : form.notes || ''} onChange={e => editEquip ? setEditForm(f => ({ ...f, notes: e.target.value })) : setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}