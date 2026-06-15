import { useState, useEffect } from 'react';
import { list_biometric_devices, register_biometric_device, update_biometric_device, delete_biometric_device, list_locations } from '../api-client';
import type { BiometricDeviceResponse, BiometricDeviceCreate, BiometricDeviceListParams, LocationResponse } from '../types';
import { DEVICE_TYPE_OPTIONS, DEVICE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BiometricDevicesPage() {
  const [data, setData] = useState<BiometricDeviceResponse[]>([]);
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BiometricDeviceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<BiometricDeviceResponse | null>(null);
  const [form, setForm] = useState<BiometricDeviceCreate>({ name: '', device_type: 'fingerprint', status: 'online', device_serial: '', location_id: '', tenant_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, loc] = await Promise.all([list_biometric_devices(filters), list_locations({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setLocations(loc.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ name: '', device_type: 'fingerprint', status: 'online', device_serial: '', location_id: '', tenant_id: '' }); setModalOpen(true); };
  const handleEdit = (item: BiometricDeviceResponse) => { setEditItem(item); setForm({ name: item.name, device_type: item.device_type, location_id: item.location_id, ip_address: item.ip_address, status: item.status, device_serial: item.device_serial, tenant_id: item.tenant_id }); setModalOpen(true); };
  const handleDelete = async (item: BiometricDeviceResponse) => { if (window.confirm('Delete this device?')) { try { await delete_biometric_device(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_biometric_device(editItem.id, form); } else { await register_biometric_device(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<BiometricDeviceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'device_type', header: 'Type' },
    { key: 'location_id', header: 'Location', render: v => (v ? locations.find(l => l.id === v)?.name || String(v) : '-') },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'online' ? 'green' : v === 'offline' ? 'gray' : 'yellow'}`}>{String(v)}</span> },
    { key: 'last_heartbeat', header: 'Last Seen', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Biometric Devices</h1><button className="btn btn-primary" onClick={handleCreate}>+ Register Device</button></div>
      <div className="filters">
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as BiometricDeviceListParams['status'] || undefined, page: 1 })}><option value="">All Statuses</option>{DEVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={filters.location_id || ''} onChange={e => setFilters({ ...filters, location_id: e.target.value || undefined, page: 1 })}><option value="">All Locations</option>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No devices found.</div> : <DataTable<BiometricDeviceResponse> data={data} columns={columns} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Device' : 'Register Device'}</h2>
            <div className="form-group"><label>Name *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label>Device Serial *</label><input value={form.device_serial} onChange={e => setForm({ ...form, device_serial: e.target.value })} /></div>
            <div className="form-group"><label>Type *</label><select value={form.device_type} onChange={e => setForm({ ...form, device_type: e.target.value as BiometricDeviceCreate['device_type'] })}>{DEVICE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Location *</label><select value={form.location_id} onChange={e => setForm({ ...form, location_id: e.target.value })}><option value="">Select Location</option>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
            <div className="form-group"><label>IP Address</label><input value={form.ip_address || ''} onChange={e => setForm({ ...form, ip_address: e.target.value || undefined })} /></div>
            <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as BiometricDeviceCreate['status'] })}>{DEVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="form-group"><label>Tenant ID *</label><input value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })} /></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Register'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}